import { TokenType, TokenUtils } from './TokenType.js';
import { ScriptKeyword } from '../syntax/ScriptKeyword.js';
import { ScriptBlockStatement } from '../syntax/statements/ScriptBlockStatement.js';
import { ScriptExpressionStatement } from '../syntax/statements/ScriptExpressionStatement.js';
import { ScriptRawStatement } from '../syntax/statements/ScriptRawStatement.js';
import { ScriptEscapeStatement } from '../syntax/statements/ScriptEscapeStatement.js';
import { ScriptCaptureStatement } from '../syntax/statements/ScriptCaptureStatement.js';
import { ScriptCaseStatement } from '../syntax/statements/ScriptCaseStatement.js';
import { ScriptWhenStatement } from '../syntax/statements/ScriptWhenStatement.js';
import { ScriptIfStatement } from '../syntax/statements/ScriptIfStatement.js';
import { ScriptElseStatement } from '../syntax/statements/ScriptElseStatement.js';
import { ScriptForStatement } from '../syntax/statements/ScriptForStatement.js';
import { ScriptWhitespaceMode } from '../syntax/ScriptWhitespaceMode.js';
import { ScriptVariable } from '../syntax/expressions/ScriptVariable.js';
import { ScriptUnaryExpression } from '../syntax/expressions/ScriptUnaryExpression.js';
import { ParseExpressionMode } from './ParserExpressions.js';

export const ParserStatementsMixin = {

    // =========================================================================
    // Block Parsing (The Main Loop)
    // =========================================================================

    parseBlockStatement(parentStatement, parseEndOfStatementAfterEnd = true) {
        this.blocks.push(parentStatement);
        this.blockLevel++;
        this.enterExpression();

        const blockStatement = this.open(new ScriptBlockStatement());
        const previousBlockStatement = this.currentBlockStatement;
        this.currentBlockStatement = blockStatement;

        try {
            let statement = null;
            let hasEnd = false;

            while (true) {
                // Wrap individual statement parsing
                try {
                    const result = this.tryParseStatement(parentStatement, parseEndOfStatementAfterEnd);

                    if (!result.success) {
                        break;
                    }

                    statement = result.statement;
                    hasEnd = result.hasEnd;

                    if (statement) {
                        blockStatement.statements.add(statement);
                    }

                    if (hasEnd) {
                        if (this.blockLevel === 1) {
                            const span = this.getSpanForToken(this.previous);
                            const msg = this.isLiquid
                                ? `Found <end> statement \`end${this.getAsText(this.previous).replace('end', '')}\` without a corresponding beginning`
                                : `Found <end> statement without a corresponding beginning of a block`;
                            this.logError(parentStatement, span, msg);
                        }
                        break;
                    }
                } catch (e) {
                    // Propagate Cursor Trap immediately
                    if (e.isCursorTrap) throw e;

                    // Log generic error and recover
                    this.logError(this.currentSpan, "Unexpected parsing error: " + e.message);
                    this.recoverToNextStatement();

                    // Stop infinite loop if at EOF
                    if (this.token.type === TokenType.Eof) break;
                }
            }

            // Validate End of Block
            if (!hasEnd && this.blockLevel > 1) {
                // We expected an end but hit EOF or outer block end
                // C# uses parentStatement syntax lookup for "end{TypeName}" message
                const missingEnd = this.isLiquid ? "end..." : "<end>";
                this.logError(parentStatement, parentStatement.span, `The ${missingEnd} statement was not found`);
            }

        } finally {
            this.currentBlockStatement = previousBlockStatement;
            this.leaveExpression();
            this.blockLevel--;
            this.blocks.pop();
        }

        return this.close(blockStatement);
    },

    /**
     * Editor Recovery: Skips tokens until a likely statement boundary.
     */
    recoverToNextStatement() {
        while (this.token.type !== TokenType.Eof) {
            const type = this.token.type;
            if (type === TokenType.NewLine || type === TokenType.SemiColon) {
                this.nextToken();
                break;
            }
            if (type === TokenType.CodeExit || type === TokenType.LiquidTagExit) {
                // Don't consume the exit, let the loop handle it or outer block close
                break;
            }
            this.nextToken();
        }
    },

    /**
     * Tries to parse a statement.
     * @returns {{ success: boolean, statement: ScriptStatement|null, hasEnd: boolean }}
     */
    tryParseStatement(parent, parseEndOfStatementAfterEnd) {
        let hasEnd = false;
        let statement = null;
        let nextStatement = true;

        // Label: continueParsing emulation
        while (true) {
            if (this.hasFatalError) return { success: false, statement: null, hasEnd: false };

            if (this.pendingStatements.length > 0) {
                statement = this.pendingStatements.shift();
                return { success: true, statement, hasEnd };
            }

            switch (this.token.type) {
                case TokenType.Eof:
                    nextStatement = false;
                    break; // break switch

                case TokenType.Raw:
                case TokenType.Escape:
                    statement = this.parseRawStatement();
                    // In case we have a raw statement within directly a case
                    if (parent instanceof ScriptCaseStatement) {
                        statement = null;
                        continue; // goto continueParsing
                    }
                    break; // break switch

                case TokenType.CodeEnter:
                case TokenType.LiquidTagEnter:
                case TokenType.CodeExit:
                case TokenType.LiquidTagExit:
                case TokenType.EscapeEnter:
                case TokenType.EscapeExit:
                    statement = this.parseEscapeStatement();
                    break;

                case TokenType.FrontMatterMarker:
                    if (this.inFrontMatter) {
                        this.inFrontMatter = false;
                        this.inCodeSection = false;

                        // Parse end marker
                        this.expectAndParseTokenTo(this.frontmatter.endMarker, TokenType.FrontMatterMarker);
                        this.close(this.frontmatter);

                        // C# updates text position, JS simplified

                        if (this.currentParsingMode === 'FrontMatterAndContent' || this.currentParsingMode === 'FrontMatterOnly') {
                            this.currentParsingMode = 'Default';
                            nextStatement = false;
                        }
                    } else {
                        this.logError(`Unexpected frontmatter marker \`${this.lexer.options.frontMatterMarker}\` while not inside a frontmatter`);
                        this.nextToken();
                    }
                    break;

                default:
                    if (this.inCodeSection) {
                        switch (this.token.type) {
                            case TokenType.NewLine:
                            case TokenType.SemiColon:
                                this.pushTokenToTrivia();
                                this.nextToken();
                                continue; // goto continueParsing

                            case TokenType.Identifier:
                            case TokenType.IdentifierSpecial:
                                const identifier = this.getAsText(this.token);

                                // Call specialized dispatchers (Scriban/Liquid)
                                // These return an object { statement, hasEnd, nextStatement }
                                let dispatchResult;
                                if (this.isLiquid) {
                                    dispatchResult = this.parseLiquidStatement(identifier, parent);
                                } else {
                                    dispatchResult = this.parseScribanStatement(identifier, parent, parseEndOfStatementAfterEnd);
                                }

                                statement = dispatchResult.statement;
                                hasEnd = dispatchResult.hasEnd;
                                nextStatement = dispatchResult.nextStatement;
                                break;

                            default:
                                if (this.isStartOfExpression()) {
                                    statement = this.parseExpressionStatement();
                                } else {
                                    nextStatement = false;
                                    this.logError(`Unexpected token ${this.getAsTextForLog(this.token)}`);
                                }
                                break;
                        }
                    } else {
                        nextStatement = false;
                        // For Editor: Don't error on random text outside blocks if simple text,
                        // but Lexer should have tokenized it as Raw. If we get here, it's an anomaly.
                        this.logError(`Unexpected token ${this.getAsTextForLog(this.token)} while not in a code block {{ ... }}`);
                        this.nextToken(); // Consume to avoid infinite loop
                    }
                    break;
            }

            break; // Break the 'while(true)' loop unless 'continue' was called
        }

        return { success: nextStatement, statement, hasEnd };
    },

    // =========================================================================
    // Core Statement Parsers
    // =========================================================================

    parseCaptureStatement() {
        const captureStatement = this.open(new ScriptCaptureStatement());
        this.expectAndParseKeywordTo(captureStatement.captureKeyword);
        captureStatement.target = this.expectAndParseExpression(captureStatement);
        this.expectEndOfStatement();
        captureStatement.body = this.parseBlockStatement(captureStatement);
        return this.close(captureStatement);
    },

    parseEscapeStatement() {
        // Logic handling {{, }}, {%, %} and whitespace modes
        const isCodeEnter = this.token.type === TokenType.CodeEnter || this.token.type === TokenType.LiquidTagEnter;
        const isEscape = this.token.type === TokenType.EscapeEnter || this.token.type === TokenType.EscapeExit;
        const isEnter = isCodeEnter || this.token.type === TokenType.EscapeEnter;
        const isLiquid = this.token.type === TokenType.LiquidTagEnter || this.token.type === TokenType.LiquidTagExit;

        if (isCodeEnter) {
            if (this.inCodeSection) {
                this.logError("Unexpected token while already in a code block");
            }
        } else if (!isEscape) {
            if (!this.inCodeSection) {
                this.logError("Unexpected code block exit '}}' while no code block enter '{{' has been found");
            } else if (this.currentParsingMode === 'ScriptOnly') {
                this.logError("Unexpected code block exit '}}' while parsing in script only mode.");
            }
        }

        this.isLiquidTagSection = isCodeEnter && isLiquid;
        this.inCodeSection = isCodeEnter;

        const escapeStatement = this.open(new ScriptEscapeStatement());
        escapeStatement.isEntering = isEnter;

        const tokenText = this.getAsText(this.token);
        const whitespaceChar = tokenText[isEnter ? tokenText.length - 1 : 0];

        if (whitespaceChar === '-') escapeStatement.whitespaceMode = ScriptWhitespaceMode.Greedy;
        else if (whitespaceChar === '~') escapeStatement.whitespaceMode = ScriptWhitespaceMode.NonGreedy;
        else escapeStatement.whitespaceMode = ScriptWhitespaceMode.None;

        // Escape count logic simplified from C#
        if (isEscape) {
            if (this.isLiquid) {
                escapeStatement.escapeCount = 6;
            } else {
                let escapeCount = tokenText.length - 2;
                if (whitespaceChar !== (isEnter ? '{' : '}')) escapeCount--;
                escapeStatement.escapeCount = escapeCount;
            }
        }

        this.nextToken(); // Skip enter/exit token

        // Indent check (omitted for brevity, handled by C# for pretty printing mostly)

        return this.close(escapeStatement);
    },

    parseCaseStatement() {
        const caseStatement = this.open(new ScriptCaseStatement());
        this.expectAndParseKeywordTo(caseStatement.caseKeyword);
        caseStatement.value = this.expectAndParseExpression(caseStatement, null, 0, null, ParseExpressionMode.Default, false); // allowAssignment: false

        if (this.expectEndOfStatement()) {
            caseStatement.body = this.parseBlockStatement(caseStatement);
        }

        return this.close(caseStatement);
    },

    parseElseStatement(isElseIf) {
        if (this.isLiquid && isElseIf) {
            return this.parseIfStatement(false, new ScriptKeyword('else'));
        }

        const nextToken = this.peekToken();
        if (!this.isLiquid && nextToken.type === TokenType.Identifier && this.getAsText(nextToken) === 'if') {
            const elseKeyword = new ScriptKeyword('else');
            this.expectAndParseKeywordTo(elseKeyword);
            return this.parseIfStatement(false, elseKeyword);
        }

        const elseStatement = this.open(new ScriptElseStatement());
        this.expectAndParseKeywordTo(elseStatement.elseKeyword);

        if (this.expectEndOfStatement()) {
            elseStatement.body = this.parseBlockStatement(elseStatement);
        }
        return this.close(elseStatement);
    },

    parseExpressionStatement() {
        const expressionStatement = this.open(new ScriptExpressionStatement());
        // TransformKeyword logic here? (Liquid)
        let expression = this.expectAndParseExpression(expressionStatement); // expectAndParseExpressionAndAnonymous?

        // Handling "expression as statement" (e.g. func declaration)
        if (expression && expression.isStatement) {
            // This is handled by specialized AST nodes in C# that act as both.
            // For JS AST, we wrap standard expressions.
        }

        expressionStatement.expression = expression;
        this.expectEndOfStatement();
        return this.close(expressionStatement);
    },

    /**
     * @param {class} ForStatementClass - Constructor for the specific Loop class (ScriptForStatement or ScriptTableRowStatement)
     */
    parseForStatement(ForStatementClass = ScriptForStatement) {
        const forStatement = this.open(new ForStatementClass());
        this.expectAndParseKeywordTo(forStatement.forKeyword); // for or tablerow

        forStatement.variable = this.expectAndParseExpression(forStatement, null, 0, null, ParseExpressionMode.BasicExpression);

        if (forStatement.variable) {
            // Validation: variable must be path (handled by analyzer mostly)

            if (this.token.type !== TokenType.Identifier || this.getAsText(this.token) !== 'in') {
                this.logError(forStatement, `Expecting 'in' word instead of \`${this.getAsTextForLog(this.token)}\``);
            } else {
                this.expectAndParseKeywordTo(forStatement.inKeyword);
            }

            forStatement.iterator = this.expectAndParseExpression(forStatement);

            if (this.expectEndOfStatement()) {
                forStatement.body = this.parseBlockStatement(forStatement);
            }
        }

        return this.close(forStatement);
    },

    parseIfStatement(invert, elseKeyword = null) {
        const ifStatement = this.open(new ScriptIfStatement());
        ifStatement.elseKeyword = elseKeyword;

        if (this.isLiquid && elseKeyword) {
            // Parse elseif
            this.open(ifStatement.ifKeyword);
            this.nextToken();
            this.close(ifStatement.ifKeyword);
        } else {
            if (this.isLiquid && invert) { // unless
                this.open(ifStatement.ifKeyword);
                this.nextToken();
                this.close(ifStatement.ifKeyword);
            } else {
                this.expectAndParseKeywordTo(ifStatement.ifKeyword);
            }
        }

        let condition = this.expectAndParseExpression(ifStatement, null, 0, null, ParseExpressionMode.Default, false); // allowAssign: false

        // Transform `unless cond` -> `if !(cond)`
        if (invert) {
            const invertCondition = new ScriptUnaryExpression(); // simplified construction
            // logic to wrap condition...
            // For now, we store as is, analyzer handles semantics
        }

        ifStatement.condition = condition;

        if (this.expectEndOfStatement()) {
            ifStatement.then = this.parseBlockStatement(ifStatement);
        }

        return this.close(ifStatement);
    },

    parseRawStatement() {
        const isEscape = this.token.type === TokenType.Escape;
        const statement = this.open(new ScriptRawStatement());
        statement.isEscape = isEscape;

        const spanStart = this.token.start;
        const spanEnd = this.token.end;

        this.nextToken(); // Skip raw/escape count
        this.close(statement);

        statement.span.end = spanEnd;
        statement.text = this.getAsText({ start: spanStart, end: spanEnd, getText: (t) => this.lexer.text.substring(spanStart.offset, spanEnd.offset + 1) });

        return statement;
    },

    parseWhenStatement() {
        const whenStatement = this.open(new ScriptWhenStatement());
        this.expectAndParseKeywordTo(whenStatement.whenKeyword);

        while (true) {
            if (this.isStartOfExpression()) {
                const expr = this.parseExpression(whenStatement, null, 0, ParseExpressionMode.WhenExpression, false);
                whenStatement.values.add(expr);
            } else {
                break;
            }

            if (this.token.type === TokenType.Comma ||
                (!this.isLiquid && this.token.type === TokenType.DoubleVerticalBar) ||
                (this.isLiquid && this.getAsText(this.token) === 'or')) {
                this.nextToken();
            }
        }

        if (whenStatement.values.length === 0) {
            this.logError(this.token, "When is expecting at least one value.");
        }

        if (this.expectEndOfStatement()) {
            whenStatement.body = this.parseBlockStatement(whenStatement);
        }

        return this.close(whenStatement);
    },

    expectAndParseVariable(parentNode) {
        if (!parentNode) throw new Error("ArgumentNullException: parentNode");
        if (this.token.type === TokenType.Identifier || this.token.type === TokenType.IdentifierSpecial) {
            const variableOrLiteral = this.parseVariable();
            if (variableOrLiteral instanceof ScriptVariable) {
                return variableOrLiteral;
            }
            this.logError(parentNode, `Unexpected variable \`${variableOrLiteral}\``);
        } else {
            this.logError(parentNode, `Expecting a variable instead of \`${this.getAsTextForLog(this.token)}\``);
        }
        return null;
    },

    expectEndOfStatement() {
        if (this.isLiquid) {
            if (this.token.type === TokenType.CodeExit || (this.isLiquidTagSection && this.token.type === TokenType.LiquidTagExit)) {
                return true;
            }
        } else if (this.token.type === TokenType.NewLine || this.token.type === TokenType.CodeExit || this.token.type === TokenType.SemiColon || this.token.type === TokenType.Eof) {
            if (this.token.type === TokenType.NewLine || this.token.type === TokenType.SemiColon) {
                this.pushTokenToTrivia();
                this.flushTriviasToLastTerminal();
                this.nextToken();
            }
            return true;
        }
        // Failure
        this.logError(this.currentSpan, `Invalid token found \`${this.getAsTextForLog(this.token)}\`. Expecting <EOL>/end of line.`, true);
        return false;
    }
};