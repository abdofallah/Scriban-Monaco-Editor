import { TokenType } from './TokenType.js';
import { Token } from './Token.js';
import { Lexer } from './Lexer.js';
import { ParserOptions } from './ParserOptions.js';
import { LogMessage, ParserMessageType } from './LogMessage.js';
import { SourceSpan } from './SourceSpan.js';
import { ScriptLang } from './ScriptLang.js';
import { ScriptMode } from './ScriptMode.js';
import { ScriptTrivia, ScriptTriviaType } from '../syntax/ScriptTrivia.js';
import { ScriptPage } from '../syntax/ScriptPage.js';
import { ScriptFrontMatter } from '../syntax/ScriptFrontMatter.js';
import { ScriptToken } from '../syntax/ScriptToken.js';

// Mixins
import { ParserTerminalsMixin } from './ParserTerminals.js';
import { ParserExpressionsMixin } from './ParserExpressions.js';
import { ParserStatementsMixin } from './ParserStatements.js';
import { ParserStatementsScribanMixin } from './ParserStatementsScriban.js';
import { ParserStatementsLiquidMixin } from './ParserStatementsLiquid.js';

export class Parser {
    /**
     * @param {Lexer} lexer 
     * @param {ParserOptions} options 
     */
    constructor(lexer, options = null) {
        if (!lexer) throw new Error("ArgumentNullException: lexer");

        this.lexer = lexer;
        this.isLiquid = lexer.options.lang === ScriptLang.Liquid;
        this.isScientific = lexer.options.lang === ScriptLang.Scientific;

        // Token stream management
        this.tokens = lexer.getAllTokens();
        this.tokenIndex = -1;
        this.tokenCount = this.tokens.length;

        // Lookahead buffer
        this.tokensPreview = [];
        this.tokensPreviewStart = 0;

        this.token = null;        // Current Token
        this.previousToken = null; // Previous Token

        // Options & Configuration
        this.options = options || new ParserOptions();
        this.currentParsingMode = lexer.options.mode;
        this.isKeepTrivia = lexer.options.keepTrivia;

        // State
        this.messages = []; // LogMessageBag
        this.hasErrors = false;
        this.hasFatalError = false;
        this.inCodeSection = false;
        this.isLiquidTagSection = false;
        this.blockLevel = 0;
        this.allowNewLineLevel = 0;
        this.inFrontMatter = false;
        this.expressionDepth = 0;
        this.isExpressionDepthLimitReached = false;

        // Trivia & Blocks
        this.trivias = [];
        this.blocks = []; // Stack<ScriptNode>
        this.pendingStatements = []; // Queue<ScriptStatement>
        this.lastTerminalWithTrivias = null;
        this.currentBlockStatement = null; // Track current block for indentation checks

        // Interpolation nesting
        this.interpolatedNestedStringChars = []; // Stack<char>

        // Editor Specific: Cursor Trap
        this.cursorPosition = -1; // -1 means disabled
        this.trappedScope = null;

        // Store context for type checking
        this.contextVariables = [];

        // Initialize first token
        this.nextToken();
    }

    /**
     * Main entry point to parse the text.
     * @param {number} [cursorPosition] - Optional cursor offset for autocomplete trap.
     * @returns {ScriptPage} The root of the AST.
     */
    run(cursorPosition = -1, contextVariables = []) {
        this.cursorPosition = cursorPosition;
        this.contextVariables = contextVariables || [];
        this.messages = [];
        this.hasErrors = false;
        this.blockLevel = 0;
        this.expressionDepth = 0;
        this.isExpressionDepthLimitReached = false;
        this.blocks = [];

        const page = this.open(new ScriptPage());

        // Handle FrontMatter
        if (this.currentParsingMode === ScriptMode.FrontMatterAndContent ||
            this.currentParsingMode === ScriptMode.FrontMatterOnly) {

            if (this.token.type !== TokenType.FrontMatterMarker) {
                this.logError(`When \`${this.currentParsingMode}\` is enabled, expecting a \`${this.lexer.options.frontMatterMarker}\` at the beginning.`);
                return null;
            }

            this.inFrontMatter = true;
            this.inCodeSection = true;

            const frontMatter = this.open(new ScriptFrontMatter());
            this.expectAndParseTokenTo(frontMatter.startMarker, TokenType.FrontMatterMarker);

            frontMatter.statements = this.parseBlockStatement(frontMatter);

            if (this.inFrontMatter) {
                this.logError(`End of frontmatter \`${this.lexer.options.frontMatterMarker}\` not found`);
            }

            page.frontMatter = this.close(frontMatter);

            if (this.currentParsingMode === ScriptMode.FrontMatterOnly) {
                return this.close(page);
            }
        } else if (this.currentParsingMode === ScriptMode.ScriptOnly) {
            this.inCodeSection = true;
        }

        // Parse Body
        page.body = this.parseBlockStatement(page);

        // Flush trivias
        if (this.isKeepTrivia && this.lastTerminalWithTrivias) {
            this.flushTriviasToLastTerminal();
        }

        if (this.lexer.hasErrors) {
            for (const error of this.lexer.errors) {
                this.messages.push(error);
            }
        }

        // Apply fix for raw statement after frontmatter
        if (page.frontMatter) {
            this.fixRawStatementAfterFrontMatter(page);
        }

        return this.close(page);
    }

    // =========================================================================
    // Token Navigation (The Heart of the Parser)
    // =========================================================================

    get current() { return this.token; }
    get previous() { return this.previousToken; }
    get currentSpan() { return this.getSpanForToken(this.token); }

    nextToken() {
        this.previousToken = this.token;

        while (true) {
            this.tokenIndex++;
            if (this.tokenIndex >= this.tokenCount) {
                this.token = Token.eof;
                return;
            }

            const t = this.tokens[this.tokenIndex];

            // --- CURSOR TRAP (Editor Feature) ---
            if (this.cursorPosition >= 0) {
                if (t.start.offset <= this.cursorPosition && t.end.offset >= this.cursorPosition) {
                    throw {
                        isCursorTrap: true,
                        // Return the hierarchy so autocomplete knows "Inside For Loop -> Inside If"
                        scopeNode: this.blocks.length > 0 ? this.blocks[this.blocks.length - 1] : null,
                        token: t,
                        blocks: [...this.blocks] // Snapshot of stack
                    };
                }
            }
            // ------------------------------------

            if (this.isHidden(t.type)) {
                if (this.isKeepTrivia) {
                    this.pushTrivia(t);
                }
                continue;
            }

            this.token = t;
            return;
        }
    }

    peekToken(count = 1) {
        let tempIndex = this.tokenIndex;
        let found = 0;

        while (true) {
            tempIndex++;
            if (tempIndex >= this.tokenCount) return Token.eof;

            const t = this.tokens[tempIndex];
            if (!this.isHidden(t.type)) {
                found++;
                if (found === count) return t;
            }
        }
    }

    isHidden(tokenType) {
        return tokenType === TokenType.Comment ||
            tokenType === TokenType.CommentMulti ||
            tokenType === TokenType.Whitespace ||
            tokenType === TokenType.WhitespaceFull ||
            (tokenType === TokenType.NewLine && this.allowNewLineLevel > 0);
    }

    pushTrivia(token) {
        let type;
        switch (token.type) {
            case TokenType.Comment: type = ScriptTriviaType.Comment; break;
            case TokenType.CommentMulti: type = ScriptTriviaType.CommentMulti; break;
            case TokenType.Whitespace: type = ScriptTriviaType.Whitespace; break;
            case TokenType.WhitespaceFull: type = ScriptTriviaType.WhitespaceFull; break;
            case TokenType.NewLine: type = ScriptTriviaType.NewLine; break;
            case TokenType.SemiColon: type = ScriptTriviaType.SemiColon; break;
            case TokenType.Comma: type = ScriptTriviaType.Comma; break;
            default: throw new Error(`Trivia type ${token.type} not supported`);
        }

        const text = this.getAsStringSlice(token);
        this.trivias.push(new ScriptTrivia(this.getSpanForToken(token), type, text));
    }

    // =========================================================================
    // AST Construction Helpers (Open/Close)
    // =========================================================================

    open(node) {
        node.span = new SourceSpan(this.lexer.sourcePath, this.token.start, this.token.end);

        if (this.isKeepTrivia && node.trivias) {
            this.flushTrivias(node, true);
        }

        this.blocks.push(node);
        return node;
    }

    close(node) {
        if (this.previousToken) {
            node.span.end = this.previousToken.end;
        }

        if (this.isKeepTrivia && node.trivias) {
            this.lastTerminalWithTrivias = node;
            this.flushTrivias(node, false);
        }

        if (this.blocks.length > 0 && this.blocks[this.blocks.length - 1] === node) {
            this.blocks.pop();
        }
        return node;
    }

    flushTrivias(element, isBefore) {
        if (this.isKeepTrivia && this.trivias.length > 0) {
            if (element.trivias) { // Ensure trivias prop exists
                if (isBefore) {
                    this.trivias.forEach(t => element.trivias.addBefore(t));
                } else {
                    this.trivias.forEach(t => element.trivias.addAfter(t));
                }
            }
            this.trivias = [];
        }
    }

    flushTriviasToLastTerminal() {
        if (this.isKeepTrivia && this.lastTerminalWithTrivias) {
            this.flushTrivias(this.lastTerminalWithTrivias, false);
        }
    }

    // =========================================================================
    // Utilities
    // =========================================================================

    getAsText(token) {
        return token.getText(this.lexer.text);
    }

    getAsStringSlice(token) {
        return token.getText(this.lexer.text);
    }

    getAsTextForLog(token) {
        const text = this.getAsText(token);
        return JSON.stringify(text); // Simple escaping
    }

    getSpanForToken(token) {
        return new SourceSpan(this.lexer.sourcePath, token.start, token.end);
    }

    matchText(token, text) {
        const tokenText = this.getAsText(token);
        return tokenText === text;
    }

    // =========================================================================
    // Error Handling
    // =========================================================================

    logError(arg1, arg2, isFatal = false) {
        let span, message;

        if (typeof arg1 === 'string') {
            span = this.currentSpan;
            message = arg1;
            isFatal = arg2 || false;
        } else if (arg1 instanceof Token) {
            span = this.getSpanForToken(arg1);
            message = arg2;
        } else if (arg1 instanceof SourceSpan) {
            span = arg1;
            message = arg2;
        } else if (arg1 && arg1.span) {
            span = arg1.span;
            message = arg2;
        }

        const log = new LogMessage(ParserMessageType.Error, span, message);
        this.messages.push(log);
        this.hasErrors = true;
        if (isFatal) this.hasFatalError = true;

        console.error(log);

        if (this.options.throwOnError) {
            const loc = span ? span.toStringSimple() : 'Unknown Location';
            throw new Error(`[Scriban Parser Error] at ${loc}: ${message}`);
        }
    }

    /**
     * Parses a token and returns it as a ScriptToken node.
     * Used by expressions to parse operators.
     */
    parseToken(tokenType) {
        const scriptToken = this.open(new ScriptToken());
        if (this.token.type !== tokenType) {
            this.logError(this.currentSpan, `Unexpected token found \`${this.getAsTextForLog(this.token)}\` while expecting \`${tokenType}\`.`);
        }
        scriptToken.tokenType = this.token.type;
        scriptToken.value = this.getAsText(this.token);
        this.nextToken();
        return this.close(scriptToken);
    }

    expectAndParseTokenTo(scriptTokenNode, expectedType) {
        this.open(scriptTokenNode);

        if (this.token.type !== expectedType) {
            this.logError(this.currentSpan, `Unexpected token \`${this.getAsTextForLog(this.token)}\`. Expected \`${expectedType}\`.`);
        } else {
            scriptTokenNode.value = this.getAsText(this.token);
            scriptTokenNode.tokenType = this.token.type;
        }

        this.nextToken();
        this.close(scriptTokenNode);
    }

    expectAndParseKeywordTo(scriptKeywordNode) {
        this.open(scriptKeywordNode);
        if (this.getAsText(this.token) !== scriptKeywordNode.value) {
            this.logError(this.currentSpan, `Unexpected keyword \`${this.getAsTextForLog(this.token)}\`. Expected \`${scriptKeywordNode.value}\`.`);
        }
        this.nextToken();
        this.close(scriptKeywordNode);
    }
}

// -----------------------------------------------------------------------------
// Apply Mixins
// -----------------------------------------------------------------------------
Object.assign(Parser.prototype, ParserTerminalsMixin);
Object.assign(Parser.prototype, ParserExpressionsMixin);
Object.assign(Parser.prototype, ParserStatementsMixin);
Object.assign(Parser.prototype, ParserStatementsScribanMixin);
Object.assign(Parser.prototype, ParserStatementsLiquidMixin);