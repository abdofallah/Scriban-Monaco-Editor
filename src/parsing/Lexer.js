import { TokenType, TokenUtils } from './TokenType.js';
import { Token } from './Token.js';
import { TextPosition } from './TextPosition.js';
import { LexerOptions } from './LexerOptions.js';
import { ScriptMode } from './ScriptMode.js';
import { ScriptLang } from './ScriptLang.js';
import { LogMessage, ParserMessageType } from './LogMessage.js';
import { SourceSpan } from './SourceSpan.js';
import { Util } from './Util.js';

const BlockType = {
    Code: 'Code',
    Escape: 'Escape',
    Raw: 'Raw'
};

export class Lexer {
    /**
     * @param {string} text 
     * @param {string} sourcePath 
     * @param {LexerOptions} options 
     */
    constructor(text, sourcePath = null, options = null) {
        if (text === null || text === undefined) throw new Error("ArgumentNullException: text");

        this.text = text;
        this.sourcePath = sourcePath || "<input>";
        this.options = options || LexerOptions.default;

        if (this.options.frontMatterMarker === null) {
            this.options.frontMatterMarker = "+++";
        }

        this.position = this.options.startPosition || new TextPosition(0, 0, 0);
        this.textLength = text.length;

        // Validation
        if (this.position.offset > this.textLength) {
            throw new Error(`ArgumentOutOfRangeException: Start position ${this.position.offset} is out of range.`);
        }

        this.blockType = this.options.mode === ScriptMode.ScriptOnly ? BlockType.Code : BlockType.Raw;
        this.pendingTokens = []; // Queue<Token>
        this.errors = [];

        this.isExpectingFrontMatter = this.options.mode === ScriptMode.FrontMatterOnly ||
            this.options.mode === ScriptMode.FrontMatterAndContent;

        this.isLiquid = this.options.lang === ScriptLang.Liquid;

        this.stripWhiteSpaceFullSpecialChar = '-';
        this.stripWhiteSpaceRestrictedSpecialChar = '~';
        this.rawEscapeSpecialChar = '%';

        // State variables
        this.c = this.textLength > 0 ? this.text[this.position.offset] : '\0';
        this.token = null;
        this.isLiquidTagBlock = false;
        this.openBraceCount = 0;
        this.escapeRawCharCount = 0;

        // String interpolation
        this.openingStringChars = []; // Stack
        this.interpJustOpened = false;
        this.interpJustClosed = false;
    }

    get hasErrors() {
        return this.errors.length > 0;
    }

    get anyInterpolationOpen() {
        return this.openingStringChars.length > 0;
    }

    /**
     * Returns all tokens by running the lexer loop until EOF.
     * @returns {Token[]}
     */
    getAllTokens() {
        const tokens = [];
        while (this.moveNext()) {
            if (this.token) {
                tokens.push(this.token);
            }
        }
        return tokens;
    }

    /**
     * Advances the lexer to the next token.
     * @returns {boolean} False if EOF reached.
     */
    moveNext() {
        // 1. Process Pending Tokens (Queue)
        if (this.pendingTokens.length > 0) {
            this.token = this.pendingTokens.shift();
            return true;
        }

        // 2. Check EOF
        if (this.token && this.token.type === TokenType.Eof) {
            return false;
        }
        if (this.position.offset === this.textLength) {
            this.token = Token.eof;
            return true;
        }

        // 3. Main Loop
        let previousPositionOffset = -1;
        let isFirstLoop = true;

        while (true) {
            // Safety guard against infinite loops
            if (!isFirstLoop && previousPositionOffset === this.position.offset) {
                // If we haven't moved but aren't at EOF, consume one char to recover
                if (this.position.offset < this.textLength) {
                    this.addError("Invalid internal state: Parser stuck. Consuming character.", this.position, this.position);
                    this.nextChar();
                } else {
                    return false;
                }
            }
            isFirstLoop = false;
            previousPositionOffset = this.position.offset;

            // --- Block Transitions ---
            if (this.options.mode !== ScriptMode.ScriptOnly) {
                // Raw -> Code
                if (this.blockType === BlockType.Raw) {
                    const wsMode = { val: TokenType.Invalid }; // Ref object simulation

                    if (this.isCodeEnterOrEscape(wsMode)) {
                        this.readCodeEnterOrEscape();
                        return true;
                    } else if (this.isExpectingFrontMatter && this.tryParseFrontMatterMarker()) {
                        this.blockType = BlockType.Code;
                        return true;
                    }
                }

                // Code -> Raw (Exit)
                if (this.blockType !== BlockType.Raw && this.isCodeExit()) {
                    const wasInBlock = this.blockType === BlockType.Code;
                    this.readCodeExitOrEscape();
                    if (wasInBlock) {
                        return true;
                    }
                    continue; // Back to raw or escape logic
                }

                // FrontMatter exit check
                if (this.blockType === BlockType.Code && this.isExpectingFrontMatter && this.tryParseFrontMatterMarker()) {
                    this.blockType = BlockType.Raw;
                    this.isExpectingFrontMatter = false;
                    return true;
                }
            }

            // EOF Check
            if (this.position.offset === this.textLength) {
                this.token = Token.eof;
                return true;
            }

            // --- Content Reading ---
            if (this.blockType === BlockType.Code) {
                if (this.isLiquid) {
                    if (this.readCodeLiquid()) break;
                } else {
                    if (this.readCode()) break;
                }
            } else {
                if (this.readRaw()) break;
            }
        }

        return true;
    }

    // =========================================================================
    // Block Logic
    // =========================================================================

    isCodeEnterOrEscape(whitespaceModeRef) {
        whitespaceModeRef.val = TokenType.Invalid;
        if (this.c === '{') {
            let i = 1;
            let nc = this.peekChar(i);

            if (!this.isLiquid) {
                while (nc === this.rawEscapeSpecialChar) {
                    i++;
                    nc = this.peekChar(i);
                }
            }

            if (nc === '{' || (this.isLiquid && nc === '%')) {
                const charSpace = this.peekChar(i + 1);
                if (charSpace === this.stripWhiteSpaceFullSpecialChar) {
                    whitespaceModeRef.val = TokenType.WhitespaceFull;
                } else if (!this.isLiquid && charSpace === this.stripWhiteSpaceRestrictedSpecialChar) {
                    whitespaceModeRef.val = TokenType.Whitespace;
                }
                return true;
            }
        }
        return false;
    }

    readCodeEnterOrEscape() {
        const start = this.currentPos();
        let end = this.currentPos();

        this.nextChar(); // Skip {

        if (!this.isLiquid) {
            while (this.c === this.rawEscapeSpecialChar) {
                this.escapeRawCharCount++;
                end = end.nextColumn();
                this.nextChar();
            }
        }

        end = end.nextColumn();
        if (this.isLiquid && this.c === '%') {
            this.isLiquidTagBlock = true;
        }
        this.nextChar(); // Skip { or %

        if (this.c === this.stripWhiteSpaceFullSpecialChar || (!this.isLiquid && this.c === this.stripWhiteSpaceRestrictedSpecialChar)) {
            end = end.nextColumn();
            this.nextChar();
        }

        if (this.escapeRawCharCount > 0) {
            this.blockType = BlockType.Escape;
            this.token = new Token(TokenType.EscapeEnter, start, end);
        } else {
            // Liquid Comment/Raw Check
            if (this.isLiquid && this.isLiquidTagBlock) {
                if (this.tryReadLiquidCommentOrRaw(start, end)) {
                    return;
                }
            }

            this.blockType = BlockType.Code;
            this.token = new Token(this.isLiquidTagBlock ? TokenType.LiquidTagEnter : TokenType.CodeEnter, start, end);
        }
    }

    isCodeExit() {
        if (this.openBraceCount > 0) return false;

        let start = 0;
        if (this.c === this.stripWhiteSpaceFullSpecialChar || (!this.isLiquid && this.c === this.stripWhiteSpaceRestrictedSpecialChar)) {
            start = 1;
        }

        const expectedClose = this.isLiquidTagBlock ? '%' : '}';
        if (this.peekChar(start) !== expectedClose || this.anyInterpolationOpen) {
            return false;
        }

        start++;
        if (!this.isLiquid) {
            for (let i = 0; i < this.escapeRawCharCount; i++) {
                if (this.peekChar(i + start) !== this.rawEscapeSpecialChar) return false;
            }
        }

        return this.peekChar(this.escapeRawCharCount + start) === '}';
    }

    readCodeExitOrEscape() {
        const start = this.currentPos();
        let whitespaceMode = TokenType.Invalid;

        if (this.c === this.stripWhiteSpaceFullSpecialChar) {
            whitespaceMode = TokenType.WhitespaceFull;
            this.nextChar();
        } else if (!this.isLiquid && this.c === this.stripWhiteSpaceRestrictedSpecialChar) {
            whitespaceMode = TokenType.Whitespace;
            this.nextChar();
        }

        this.nextChar(); // skip } or %

        if (!this.isLiquid) {
            for (let i = 0; i < this.escapeRawCharCount; i++) {
                this.nextChar();
            }
        }

        const end = this.currentPos();
        this.nextChar(); // skip final }

        if (this.escapeRawCharCount > 0) {
            this.pendingTokens.push(new Token(TokenType.EscapeExit, start, end));
            this.escapeRawCharCount = 0;
        } else {
            this.token = new Token(this.isLiquidTagBlock ? TokenType.LiquidTagExit : TokenType.CodeExit, start, end);
        }

        // Eat spaces after exit
        if (whitespaceMode !== TokenType.Invalid) {
            const startSpace = this.currentPos();
            const endSpaceRef = { val: new TextPosition(0, 0, 0) };
            if (this.consumeWhitespace(whitespaceMode === TokenType.Whitespace, endSpaceRef, whitespaceMode === TokenType.Whitespace)) {
                this.pendingTokens.push(new Token(whitespaceMode, startSpace, endSpaceRef.val));
            }
        }

        this.isLiquidTagBlock = false;
        this.blockType = BlockType.Raw;
    }

    /**
     * @param {TextPosition} codeEnterStart 
     * @param {TextPosition} codeEnterEnd 
     */
    tryReadLiquidCommentOrRaw(codeEnterStart, codeEnterEnd) {
        let start = this.currentPos();
        let offset = 0;
        const offsetRef = { val: 0 };

        this.peekSkipSpaces(offsetRef);
        offset = offsetRef.val;

        let isComment = false;

        // Check for "comment" or "raw"
        if ((isComment = this.tryMatchPeek("comment", offset, offsetRef)) || this.tryMatchPeek("raw", offset, offsetRef)) {
            offset = offsetRef.val;
            this.peekSkipSpaces(offsetRef);
            offset = offsetRef.val;

            // Check for closing %}
            if (this.tryMatchPeek("%}", offset, offsetRef)) {
                offset = offsetRef.val;

                // We found a valid start tag. Update positions to include the {% comment %}
                codeEnterEnd = new TextPosition(start.offset + offset - 1, start.line, start.column + offset - 1);
                start = new TextPosition(start.offset + offset, start.line, start.column + offset);

                // Reinitialize position to the char before the content starts
                // In C# this logic manipulates _position relative to start.
                // We simulate this by advancing safely.

                // Advance lexer to the start of content (consume the tag we just peeked)
                for (let k = 0; k < offset; k++) this.nextChar();

                // Scanning loop for the end tag
                while (true) {
                    const end = this.currentPos();
                    this.nextChar();

                    const codeExitStart = this.currentPos();

                    if (this.c === '{') {
                        this.nextChar();
                        if (this.c === '%') {
                            this.nextChar();
                            if (this.c === '-') {
                                this.nextChar();
                            }
                            this.skipSpaces();

                            if (this.tryMatch(isComment ? "endcomment" : "endraw")) {
                                this.skipSpaces();
                                if (this.c === '-') {
                                    this.nextChar();
                                }
                                if (this.c === '%') {
                                    this.nextChar();
                                    if (this.c === '}') {
                                        const codeExitEnd = this.currentPos();
                                        this.nextChar(); // Skip }

                                        this.blockType = BlockType.Raw;

                                        if (isComment) {
                                            // Generate 3 tokens: CodeEnter, CommentMulti, CodeExit
                                            this.token = new Token(TokenType.CodeEnter, codeEnterStart, codeEnterEnd);
                                            this.pendingTokens.push(new Token(TokenType.CommentMulti, start, end));
                                            this.pendingTokens.push(new Token(TokenType.CodeExit, codeExitStart, codeExitEnd));
                                        } else {
                                            // Generate 3 tokens: EscapeEnter, Escape, EscapeExit
                                            this.token = new Token(TokenType.EscapeEnter, codeEnterStart, codeEnterEnd);
                                            this.pendingTokens.push(new Token(TokenType.Escape, start, end));
                                            this.pendingTokens.push(new Token(TokenType.EscapeExit, codeExitStart, codeExitEnd));
                                        }

                                        this.isLiquidTagBlock = false;
                                        return true;
                                    }
                                }
                            }
                        }
                    } else if (this.c === '\0') {
                        break;
                    }
                }
            }
        }
        return false;
    }

    // =========================================================================
    // Readers
    // =========================================================================

    readRaw() {
        const start = this.currentPos();
        let end = new TextPosition(-1, 0, 0);
        let nextCodeEnterOrEscapeExit = false;
        let whitespaceMode = { val: TokenType.Invalid };

        let isEmptyRaw = false;
        let lastSpaceFull = TextPosition.eof;
        let beforeSpaceFull = TextPosition.eof;
        let lastSpaceRestricted = TextPosition.eof;
        let beforeSpaceRestricted = TextPosition.eof;

        while (this.c !== '\0') {
            if ((this.blockType === BlockType.Raw && this.isCodeEnterOrEscape(whitespaceMode)) ||
                (this.blockType === BlockType.Escape && this.isCodeExit())) {
                isEmptyRaw = end.offset < 0;
                nextCodeEnterOrEscapeExit = true;
                break;
            }

            if (this.isWhitespace(this.c)) {
                if (lastSpaceFull.offset < 0) {
                    lastSpaceFull = this.currentPos();
                    beforeSpaceFull = end;
                }

                const isNewLine = this.c === '\n' || (this.c === '\r' && this.peekChar() !== '\n');
                if (!isNewLine) {
                    if (lastSpaceRestricted.offset < 0) {
                        lastSpaceRestricted = this.currentPos();
                        beforeSpaceRestricted = end;
                    }
                } else {
                    lastSpaceRestricted = TextPosition.eof;
                    beforeSpaceRestricted = TextPosition.eof;
                }
            } else {
                lastSpaceFull = TextPosition.eof;
                beforeSpaceFull = TextPosition.eof;
                lastSpaceRestricted = TextPosition.eof;
                beforeSpaceRestricted = TextPosition.eof;
            }

            end = this.currentPos();
            this.nextChar();
        }

        if (end.offset < 0) end = start;

        // Whitespace stripping logic
        let lastSpace = lastSpaceFull;
        let beforeSpace = beforeSpaceFull;
        if (whitespaceMode.val === TokenType.Whitespace) {
            lastSpace = lastSpaceRestricted;
            beforeSpace = beforeSpaceRestricted;
        }

        if (whitespaceMode.val !== TokenType.Invalid && lastSpace.offset >= 0) {
            this.pendingTokens.push(new Token(whitespaceMode.val, lastSpace, end));
            if (beforeSpace.offset < 0) return false;
            end = beforeSpace;
        }

        if (nextCodeEnterOrEscapeExit && isEmptyRaw) {
            // Adjust end if raw was empty
            end = new TextPosition(start.offset - 1, start.line, start.column - 1);
        }

        this.token = new Token(this.blockType === BlockType.Escape ? TokenType.Escape : TokenType.Raw, start, end);

        if (!nextCodeEnterOrEscapeExit) {
            this.nextChar();
        }

        return true;
    }

    readCode() {
        const start = this.currentPos();
        let hasTokens = true;

        if (this.tryMatchCustomToken(start)) return true;

        if (this.interpJustOpened) {
            const pos = new TextPosition(this.position.offset - 1, this.position.line, this.position.column - 1);
            this.token = new Token(TokenType.OpenInterpolatedBrace, pos, pos);
            this.interpJustOpened = false;
            return true;
        } else if (this.interpJustClosed) {
            this.interpJustClosed = false;
            this.readInterpolatedString();
            return true;
        }

        switch (this.c) {
            case '\n':
                this.token = new Token(TokenType.NewLine, start, this.currentPos());
                this.nextChar();
                this.consumeWhitespace(false, { val: this.token.end });
                break;
            case ';':
                this.token = new Token(TokenType.SemiColon, start, this.currentPos());
                this.nextChar();
                break;
            case '\r':
                this.nextChar();
                if (this.c === '\n') {
                    this.token = new Token(TokenType.NewLine, start, this.currentPos());
                    this.nextChar();
                    this.consumeWhitespace(false, { val: this.token.end });
                } else {
                    this.token = new Token(TokenType.NewLine, start, start);
                    this.consumeWhitespace(false, { val: this.token.end });
                }
                break;
            case ':': this.setSingleCharToken(TokenType.Colon, start); break;
            case '@': this.setSingleCharToken(TokenType.Arroba, start); break;
            case '^':
                this.nextChar();
                if (this.c === '^') {
                    this.token = new Token(TokenType.DoubleCaret, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Caret, start, start);
                }
                break;
            case '*':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.AsteriskEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Asterisk, start, start);
                }
                break;
            case '/':
                this.nextChar();
                if (this.c === '/') {
                    this.token = new Token(TokenType.DoubleDivide, start, this.currentPos());
                    this.nextChar();
                    if (this.c === '=') {
                        this.token = new Token(TokenType.DoubleDivideEqual, start, this.currentPos());
                        this.nextChar();
                    }
                } else if (this.c === '=') {
                    this.token = new Token(TokenType.DivideEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Divide, start, start);
                }
                break;
            case '+':
                this.nextChar();
                if (this.c === '+') {
                    this.token = new Token(TokenType.DoublePlus, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '=') {
                    this.token = new Token(TokenType.PlusEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Plus, start, start);
                }
                break;
            case '-':
                this.nextChar();
                if (this.c === '-') {
                    this.token = new Token(TokenType.DoubleMinus, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '=') {
                    this.token = new Token(TokenType.MinusEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Minus, start, start);
                }
                break;
            case '%':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.PercentEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Percent, start, start);
                }
                break;
            case ',': this.setSingleCharToken(TokenType.Comma, start); break;
            case '&':
                this.nextChar();
                if (this.c === '&') {
                    this.token = new Token(TokenType.DoubleAmp, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Amp, start, start);
                }
                break;
            case '?':
                this.nextChar();
                if (this.c === '?') {
                    this.token = new Token(TokenType.DoubleQuestion, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '.') {
                    this.token = new Token(TokenType.QuestionDot, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '!') {
                    this.token = new Token(TokenType.QuestionExclamation, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Question, start, start);
                }
                break;
            case '|':
                this.nextChar();
                if (this.c === '|') {
                    this.token = new Token(TokenType.DoubleVerticalBar, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '>') {
                    this.token = new Token(TokenType.PipeGreater, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.VerticalBar, start, start);
                }
                break;
            case '.':
                this.nextChar();
                if (this.c === '.') {
                    const idx = this.currentPos();
                    this.nextChar();
                    if (this.c === '<') {
                        this.token = new Token(TokenType.DoubleDotLess, start, this.currentPos());
                        this.nextChar();
                    } else if (this.c === '.') {
                        this.token = new Token(TokenType.TripleDot, start, this.currentPos());
                        this.nextChar();
                    } else {
                        this.token = new Token(TokenType.DoubleDot, start, idx);
                    }
                } else {
                    this.token = new Token(TokenType.Dot, start, start);
                }
                break;
            case '=':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.DoubleEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Equal, start, start);
                }
                break;
            case '!':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.ExclamationEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Exclamation, start, start);
                }
                break;
            case '<':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.LessEqual, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '<') {
                    this.token = new Token(TokenType.DoubleLessThan, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Less, start, start);
                }
                break;
            case '>':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.GreaterEqual, start, this.currentPos());
                    this.nextChar();
                } else if (this.c === '>') {
                    this.token = new Token(TokenType.DoubleGreaterThan, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Greater, start, start);
                }
                break;
            case '(': this.setSingleCharToken(TokenType.OpenParen, start); break;
            case ')': this.setSingleCharToken(TokenType.CloseParen, start); break;
            case '[': this.setSingleCharToken(TokenType.OpenBracket, start); break;
            case ']': this.setSingleCharToken(TokenType.CloseBracket, start); break;
            case '{':
                this.openBraceCount++;
                this.setSingleCharToken(TokenType.OpenBrace, start);
                break;
            case '}':
                if (this.anyInterpolationOpen) {
                    this.interpJustClosed = true;
                    this.token = new Token(TokenType.CloseInterpolatedBrace, this.position, this.position);
                } else {
                    if (this.openBraceCount > 0) {
                        this.openBraceCount--;
                        this.setSingleCharToken(TokenType.CloseBrace, start);
                    } else {
                        if (this.options.mode !== ScriptMode.ScriptOnly && this.isCodeExit()) {
                            hasTokens = false;
                        } else {
                            this.addError("Unexpected } while no matching {", this.position, this.position);
                            this.setSingleCharToken(TokenType.CloseBrace, start);
                        }
                    }
                }
                break;
            case '#': this.readComment(); break;
            case '"':
            case "'": this.readString(); break;
            case '`': this.readVerbatimString(); break;
            case '\0': this.token = Token.eof; break;
            default:
                // Whitespace fallback
                const lastSpaceRef = { val: new TextPosition(0, 0, 0) };
                if (this.consumeWhitespace(true, lastSpaceRef)) {
                    if (this.options.keepTrivia) {
                        this.token = new Token(TokenType.Whitespace, start, lastSpaceRef.val);
                    } else {
                        hasTokens = false;
                    }
                    break;
                }

                // Identifiers
                const specialIdentifier = this.c === '$';
                const nextChar = this.peekChar(1);
                if (specialIdentifier && (nextChar === '"' || nextChar === "'")) {
                    this.readInterpolatedString();
                } else if (this.isFirstIdentifierLetter(this.c) || specialIdentifier) {
                    this.readIdentifier(specialIdentifier);
                } else if (this.isDigit(this.c)) {
                    this.readNumber();
                } else {
                    this.token = new Token(TokenType.Invalid, this.position, this.position);
                    this.nextChar();
                }
                break;
        }
        return hasTokens;
    }

    readIdentifier(special) {
        const start = this.currentPos();
        let beforePosition = this.currentPos();
        let first = true;

        do {
            beforePosition = this.currentPos();
            this.nextChar();

            // $$ special variable
            if (first && special && this.c === '$') {
                this.token = new Token(TokenType.IdentifierSpecial, start, this.currentPos());
                this.nextChar();
                return;
            }
            first = false;
        } while (this.isIdentifierLetter(this.c));

        this.token = new Token(special ? TokenType.IdentifierSpecial : TokenType.Identifier, start, beforePosition);

        // Liquid Include Implicit String Support
        if (this.isLiquid && this.options.enableIncludeImplicitString &&
            this.token.value(this.text) === "include" && this.isWhitespace(this.c)) {

            let startSpace = this.currentPos();
            const endSpaceRef = { val: startSpace };
            this.consumeWhitespace(false, endSpaceRef); // Skip space

            // Push the whitespace token
            this.pendingTokens.push(new Token(TokenType.Whitespace, startSpace, endSpaceRef.val));

            const startPath = this.currentPos();
            let endPath = startPath;

            // Read path until space or tag exit
            while (!this.isWhitespace(this.c) && this.c !== '\0' && this.c !== '%' && this.peekChar() !== '}') {
                endPath = this.currentPos();
                this.nextChar();
            }
            this.pendingTokens.push(new Token(TokenType.ImplicitString, startPath, endPath));
        }
    }

    readString() {
        const start = this.currentPos();
        let end = this.currentPos();
        const startChar = this.c;
        this.nextChar();

        while (true) {
            if (this.c === '\\') {
                end = this.currentPos();
                this.nextChar();
                if (this.c !== '\0') {
                    end = this.currentPos();
                    this.nextChar();
                }
            } else if (this.c === '\0') {
                this.addError(`Unexpected end of file while parsing string`, end, end);
                return;
            } else if (this.c === startChar) {
                end = this.currentPos();
                this.nextChar();
                break;
            } else {
                end = this.currentPos();
                this.nextChar();
            }
        }
        this.token = new Token(TokenType.String, start, end);
    }

    readInterpolatedString() {
        const start = this.currentPos();
        let end = this.currentPos();

        let startChar = this.c;
        let readingInterpolation = !(this.c === '"' || this.c === "'" || this.c === '$');

        if (readingInterpolation) {
            startChar = this.openingStringChars[this.openingStringChars.length - 1];
        }

        if (startChar === '$') {
            this.nextChar();
            startChar = this.c;
        }

        this.nextChar(); // Skip start char

        while (true) {
            if (this.c === '\\') {
                end = this.currentPos();
                this.nextChar();
                if (this.c !== '\0') this.nextChar();
            } else if (this.c === '\0') {
                this.addError(`Unexpected EOF in interpolated string`, end, end);
                return;
            } else if (this.c === '{') {
                end = this.currentPos();
                if (!readingInterpolation) {
                    this.token = new Token(TokenType.BeginInterpolatedString, start, end);
                    this.openingStringChars.push(startChar);
                } else {
                    this.token = new Token(TokenType.ContinuationInterpolatedString, start, end);
                }
                this.nextChar();
                this.interpJustOpened = true;
                return;
            } else if (this.c === startChar) {
                end = this.currentPos();
                this.nextChar();
                break;
            } else {
                end = this.currentPos();
                this.nextChar();
            }
        }

        if (readingInterpolation) {
            this.openingStringChars.pop();
            this.token = new Token(TokenType.EndingInterpolatedString, start, end);
        } else {
            this.token = new Token(TokenType.InterpolatedString, start, end);
        }
    }

    readNumber() {
        const start = this.currentPos();
        let end = this.currentPos();
        let isFloat = false;

        const isZero = this.c === '0';
        this.nextChar();

        if (isZero && this.c === 'x') {
            this.readHexa(start);
            return;
        }
        if (isZero && this.c === 'b') {
            this.readBinary(start);
            return;
        }

        if (this.isDigit(this.c) || this.c === '_') {
            do {
                end = this.currentPos();
                this.nextChar();
            } while (this.isDigit(this.c) || this.c === '_');
        }

        if (this.c === '.') {
            const nc = this.peekChar();
            // Check for range .. or ... -> not a float
            if (nc !== '.' && (this.isDigit(nc) || nc === 'e' || nc === 'E')) {
                isFloat = true;
                end = this.currentPos();
                this.nextChar();
                while (this.isDigit(this.c)) {
                    end = this.currentPos();
                    this.nextChar();
                }
            }
        }

        if (this.c === 'e' || this.c === 'E') {
            isFloat = true;
            end = this.currentPos();
            this.nextChar();
            if (this.c === '+' || this.c === '-') {
                end = this.currentPos();
                this.nextChar();
            }
            while (this.isDigit(this.c)) {
                end = this.currentPos();
                this.nextChar();
            }
        }

        this.token = new Token(isFloat ? TokenType.Float : TokenType.Integer, start, end);
    }

    readHexa(start) {
        let end = this.currentPos();
        this.nextChar(); // x
        while (Util.isHex(this.c) || this.c === '_') {
            end = this.currentPos();
            this.nextChar();
        }
        this.token = new Token(TokenType.HexaInteger, start, end);
    }

    readBinary(start) {
        let end = this.currentPos();
        this.nextChar(); // b
        while (this.c === '0' || this.c === '1' || this.c === '_') {
            end = this.currentPos();
            this.nextChar();
        }
        this.token = new Token(TokenType.BinaryInteger, start, end);
    }

    readComment() {
        const start = this.currentPos();
        let end = this.currentPos();
        this.nextChar(); // #

        if (this.c === '#') {
            // Multiline
            this.nextChar();
            while (!this.isCodeExit() && this.c !== '\0') {
                if (this.c === '#' && this.peekChar() === '#') {
                    end = this.currentPos();
                    this.nextChar(); this.nextChar();
                    break;
                }
                end = this.currentPos();
                this.nextChar();
            }
            this.token = new Token(TokenType.CommentMulti, start, end);
        } else {
            // Single line
            while (!this.isCodeExit() && this.c !== '\0' && this.c !== '\r' && this.c !== '\n') {
                end = this.currentPos();
                this.nextChar();
            }
            this.token = new Token(TokenType.Comment, start, end);
        }
    }

    readVerbatimString() {
        const start = this.currentPos();
        let end = this.currentPos();
        this.nextChar(); // `
        while (true) {
            if (this.c === '`') {
                end = this.currentPos();
                this.nextChar();
                // Double backtick escape
                if (this.c === '`') {
                    end = this.currentPos();
                    this.nextChar();
                } else {
                    break;
                }
            } else if (this.c === '\0') {
                this.addError("Unexpected EOF in verbatim string", end, end);
                return;
            } else {
                end = this.currentPos();
                this.nextChar();
            }
        }
        this.token = new Token(TokenType.VerbatimString, start, end);
    }

    // =========================================================================
    // Helpers
    // =========================================================================

    /**
     * @param {string} text 
     * @returns {boolean}
     */
    tryMatch(text) {
        for (let i = 0; i < text.length; i++) {
            if (this.c !== text[i]) {
                return false;
            }
            this.nextChar();
        }
        return true;
    }

    /**
     * @param {string} text 
     * @param {number} offset 
     * @param {object} offsetRef { val: number }
     * @returns {boolean}
     */
    tryMatchPeek(text, offset, offsetRef) {
        offsetRef.val = offset;
        for (let index = 0; index < text.length; offset++, index++) {
            if (this.peekChar(offset) !== text[index]) {
                return false;
            }
        }
        offsetRef.val = offset;
        return true;
    }

    /**
     * @param {object} iRef { val: number }
     */
    peekSkipSpaces(iRef) {
        while (true) {
            const nc = this.peekChar(iRef.val);
            if (nc === ' ' || nc === '\t') {
                iRef.val++;
            } else {
                break;
            }
        }
    }

    skipSpaces() {
        while (this.isWhitespace(this.c)) {
            this.nextChar();
        }
    }

    setSingleCharToken(type, start) {
        this.token = new Token(type, start, start);
        this.nextChar();
    }

    consumeWhitespace(stopAtNewLine, lastSpaceRef, keepNewLine = false) {
        const start = this.position.offset;
        while (this.isWhitespace(this.c)) {
            if (stopAtNewLine && this.isNewLine(this.c)) {
                if (keepNewLine) {
                    lastSpaceRef.val = this.currentPos();
                    this.nextChar();
                }
                break;
            }
            lastSpaceRef.val = this.currentPos();
            this.nextChar();
        }
        return this.position.offset !== start;
    }

    tryParseFrontMatterMarker() {
        const start = this.currentPos();
        let end = this.currentPos();

        const marker = this.options.frontMatterMarker;
        let i = 0;
        // Check for +++ (or custom marker)
        for (; i < marker.length; i++) {
            if (this.peekChar(i) !== marker[i]) {
                return false;
            }
        }

        // Consume trailing spaces/tabs on the same line
        let pc = this.peekChar(i);
        while (pc === ' ' || pc === '\t') {
            i++;
            pc = this.peekChar(i);
        }

        let valid = false;

        // Must end with a newline
        if (pc === '\n') {
            valid = true;
        } else if (pc === '\r') {
            valid = true;
            if (this.peekChar(i + 1) === '\n') {
                i++;
            }
        }

        if (valid) {
            // Advance the lexer by the calculated amount (marker + spaces)
            // Note: C# uses while(i-- >= 0), meaning it consumes the marker AND the newline characters.
            while (i-- >= 0) {
                end = this.currentPos();
                this.nextChar();
            }

            this.token = new Token(TokenType.FrontMatterMarker, start, end);
            return true;
        }

        return false;
    }

    tryMatchCustomToken(start) {
        // Implementation hook for custom tokens if needed
        return false;
    }

    readCodeLiquid() {
        const start = this.currentPos();
        let hasTokens = true;

        switch (this.c) {
            case ':': this.setSingleCharToken(TokenType.Colon, start); break;
            case ',': this.setSingleCharToken(TokenType.Comma, start); break;
            case '|': this.setSingleCharToken(TokenType.VerticalBar, start); break;
            case '?':
                this.nextChar();
                this.token = new Token(TokenType.Question, start, start);
                break;
            case '-':
                this.token = new Token(TokenType.Minus, start, start);
                this.nextChar();
                break;
            case '.':
                this.nextChar();
                if (this.c === '.') {
                    this.token = new Token(TokenType.DoubleDot, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Dot, start, start);
                }
                break;
            case '!':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.ExclamationEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Invalid, start, start);
                }
                break;
            case '=':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.DoubleEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Equal, start, start);
                }
                break;
            case '<':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.LessEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Less, start, start);
                }
                break;
            case '>':
                this.nextChar();
                if (this.c === '=') {
                    this.token = new Token(TokenType.GreaterEqual, start, this.currentPos());
                    this.nextChar();
                } else {
                    this.token = new Token(TokenType.Greater, start, start);
                }
                break;
            case '(': this.setSingleCharToken(TokenType.OpenParen, start); break;
            case ')': this.setSingleCharToken(TokenType.CloseParen, start); break;
            case '[': this.setSingleCharToken(TokenType.OpenBracket, start); break;
            case ']': this.setSingleCharToken(TokenType.CloseBracket, start); break;
            case '"':
            case "'":
                this.readString();
                break;
            case '\0':
                this.token = Token.eof;
                break;
            default:
                // Whitespace
                const lastSpaceRef = { val: new TextPosition(0, 0, 0) };
                if (this.consumeWhitespace(true, lastSpaceRef)) {
                    if (this.options.keepTrivia) {
                        this.token = new Token(TokenType.Whitespace, start, lastSpaceRef.val);
                    } else {
                        hasTokens = false;
                    }
                    break;
                }

                if (this.isFirstIdentifierLetter(this.c)) {
                    this.readIdentifier(false);
                } else if (this.isDigit(this.c)) {
                    this.readNumber();
                } else {
                    this.token = new Token(TokenType.Invalid, this.position, this.position);
                    this.nextChar();
                }
                break;
        }

        return hasTokens;
    }

    addError(message, start, end) {
        this.token = new Token(TokenType.Invalid, start, end);
        this.errors.push(new LogMessage(ParserMessageType.Error, new SourceSpan(this.sourcePath, start, end), message));
    }

    nextChar() {
        this.position.offset++;
        if (this.position.offset < this.textLength) {
            const nc = this.text[this.position.offset];
            if (this.c === '\n' || (this.c === '\r' && nc !== '\n')) {
                this.position.column = 0;
                this.position.line++;
            } else {
                this.position.column++;
            }
            this.c = nc;
        } else {
            this.position.offset = this.textLength;
            this.c = '\0';
        }
    }

    peekChar(count = 1) {
        const offset = this.position.offset + count;
        return offset >= 0 && offset < this.textLength ? this.text[offset] : '\0';
    }

    currentPos() {
        return new TextPosition(this.position.offset, this.position.line, this.position.column);
    }

    isDigit(c) {
        return c >= '0' && c <= '9';
    }

    isWhitespace(c) {
        return c === ' ' || c === '\t' || c === '\r' || c === '\n';
    }

    isNewLine(c) {
        return c === '\n';
    }

    isFirstIdentifierLetter(c) {
        return c === '_' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
    }

    isIdentifierLetter(c) {
        return this.isFirstIdentifierLetter(c) || this.isDigit(c);
    }
}