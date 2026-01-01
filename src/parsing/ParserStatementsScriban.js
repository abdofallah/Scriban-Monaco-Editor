import { TokenType } from './TokenType.js';
import { ScriptKeyword } from '../syntax/ScriptKeyword.js';
import { ScriptToken } from '../syntax/ScriptToken.js';
import { ScriptEndStatement } from '../syntax/statements/ScriptEndStatement.js';
import { ScriptWrapStatement } from '../syntax/statements/ScriptWrapStatement.js';
import { ScriptIfStatement } from '../syntax/statements/ScriptIfStatement.js';
import { ScriptCaseStatement } from '../syntax/statements/ScriptCaseStatement.js';
import { ScriptWhenStatement } from '../syntax/statements/ScriptWhenStatement.js';
import { ScriptElseStatement } from '../syntax/statements/ScriptElseStatement.js';
import { ScriptForStatement } from '../syntax/statements/ScriptForStatement.js';
import { ScriptTableRowStatement } from '../syntax/statements/ScriptTableRowStatement.js';
import { ScriptWithStatement } from '../syntax/statements/ScriptWithStatement.js';
import { ScriptImportStatement } from '../syntax/statements/ScriptImportStatement.js';
import { ScriptReadOnlyStatement } from '../syntax/statements/ScriptReadOnlyStatement.js';
import { ScriptWhileStatement } from '../syntax/statements/ScriptWhileStatement.js';
import { ScriptBreakStatement } from '../syntax/statements/ScriptBreakStatement.js';
import { ScriptContinueStatement } from '../syntax/statements/ScriptContinueStatement.js';
import { ScriptFunction } from '../syntax/statements/ScriptFunction.js';
import { ScriptReturnStatement } from '../syntax/statements/ScriptReturnStatement.js';
import { ScriptCaptureStatement } from '../syntax/statements/ScriptCaptureStatement.js';
import { ScriptParameter } from '../syntax/statements/ScriptParameter.js';
import { ScriptVariable, ScriptVariableGlobal } from '../syntax/expressions/ScriptVariable.js';
import { ScriptLiteral } from '../syntax/expressions/ScriptLiteral.js';
import { ScriptRawStatement } from '../syntax/statements/ScriptRawStatement.js';
import { ScriptList } from '../syntax/ScriptList.js';

export const ParserStatementsScribanMixin = {

    /**
     * Dispatches parsing based on the identifier keyword.
     * @returns {{ statement: ScriptStatement, hasEnd: boolean, nextStatement: boolean }}
     */
    parseScribanStatement(identifier, parent, parseEndOfStatementAfterEnd) {
        let statement = null;
        let hasEnd = false;
        let nextStatement = true;
        const startToken = this.token;

        switch (identifier) {
            case "end":
                hasEnd = true;
                statement = this.parseEndStatement(parseEndOfStatementAfterEnd);
                break;
            case "wrap":
                this.checkNotInCase(parent, startToken);
                statement = this.parseWrapStatement();
                break;
            case "if":
                this.checkNotInCase(parent, startToken);
                statement = this.parseIfStatement(false, null);
                break;
            case "case":
                this.checkNotInCase(parent, startToken);
                statement = this.parseCaseStatement();
                break;
            case "when":
                const whenStatement = this.parseWhenStatement();
                // Link to parent if possible
                if (parent instanceof ScriptWhenStatement) {
                    parent.next = whenStatement;
                } else if (parent instanceof ScriptCaseStatement) {
                    statement = whenStatement;
                } else {
                    nextStatement = false;
                    this.logError(startToken, "A `when` condition must be preceded by another `when`/`else`/`case` condition");
                }
                hasEnd = true;
                break;
            case "else":
                const nextCondition = this.parseElseStatement(false);
                if (parent instanceof ScriptIfStatement) {
                    parent.else = nextCondition;
                } else if (parent instanceof ScriptWhenStatement) {
                    parent.next = nextCondition;
                } else if (parent instanceof ScriptForStatement) {
                    if (nextCondition instanceof ScriptElseStatement) {
                        parent.else = nextCondition;
                    } else {
                        this.logError(nextCondition.span, "Invalid if/else combination within a for statement.");
                    }
                } else {
                    nextStatement = false;
                    this.logError(startToken, "A else condition must be preceded by another if/else/when condition or a for loop.");
                }
                hasEnd = true;
                break;
            case "for":
                this.checkNotInCase(parent, startToken);
                if (this.peekToken().type === TokenType.Dot) {
                    statement = this.parseExpressionStatement();
                } else {
                    statement = this.parseForStatement(ScriptForStatement);
                }
                break;
            case "tablerow":
                if (this.isScientific) {
                    this.checkNotInCase(parent, startToken);
                    statement = this.parseExpressionStatement();
                } else {
                    this.checkNotInCase(parent, startToken);
                    if (this.peekToken().type === TokenType.Dot) {
                        statement = this.parseExpressionStatement();
                    } else {
                        statement = this.parseForStatement(ScriptTableRowStatement);
                    }
                }
                break;
            case "with":
                this.checkNotInCase(parent, startToken);
                statement = this.parseWithStatement();
                break;
            case "import":
                this.checkNotInCase(parent, startToken);
                statement = this.parseImportStatement();
                break;
            case "readonly":
                this.checkNotInCase(parent, startToken);
                statement = this.parseReadOnlyStatement();
                break;
            case "while":
                this.checkNotInCase(parent, startToken);
                if (this.peekToken().type === TokenType.Dot) {
                    statement = this.parseExpressionStatement();
                } else {
                    statement = this.parseWhileStatement();
                }
                break;
            case "break":
                this.checkNotInCase(parent, startToken);
                const breakStatement = this.open(new ScriptBreakStatement());
                statement = breakStatement;
                this.expectAndParseKeywordTo(breakStatement.breakKeyword);
                this.expectEndOfStatement();
                this.close(statement);
                break;
            case "continue":
                this.checkNotInCase(parent, startToken);
                const continueStatement = this.open(new ScriptContinueStatement());
                statement = continueStatement;
                this.expectAndParseKeywordTo(continueStatement.continueKeyword);
                this.expectEndOfStatement();
                this.close(statement);
                break;
            case "func":
                this.checkNotInCase(parent, startToken);
                statement = this.parseFunctionStatement(false);
                break;
            case "ret":
                this.checkNotInCase(parent, startToken);
                statement = this.parseReturnStatement();
                break;
            case "capture":
                this.checkNotInCase(parent, startToken);
                statement = this.parseCaptureStatement();
                break;
            case "do":
            // 'do' is usually handled as an expression (Anonymous Function), but if it appears as a statement?
            // Scriban Parser C# treats 'do' in ParseScribanStatement default case -> ExpressionStatement.
            // So we fall through to default.
            default:
                this.checkNotInCase(parent, startToken);
                statement = this.parseExpressionStatement();
                break;
        }

        return { statement, hasEnd, nextStatement };
    },

    parseEndStatement(parseEndOfStatementAfterEnd) {
        const endStatement = this.open(new ScriptEndStatement());
        this.expectAndParseKeywordTo(endStatement.endKeyword);
        if (parseEndOfStatementAfterEnd) {
            this.expectEndOfStatement();
        }
        return this.close(endStatement);
    },

    parseFunctionStatement(isAnonymous) {
        const scriptFunction = this.open(new ScriptFunction());
        const previousExpressionLevel = this.expressionLevel;

        try {
            this.expressionLevel = 0;

            if (isAnonymous) {
                scriptFunction.nameOrDoToken = new ScriptKeyword('do');
                this.expectAndParseKeywordTo(scriptFunction.nameOrDoToken);
            } else {
                scriptFunction.funcToken = new ScriptKeyword('func');
                this.expectAndParseKeywordTo(scriptFunction.funcToken);
                scriptFunction.nameOrDoToken = this.expectAndParseVariable(scriptFunction);
            }

            // Explicit parameters with parenthesis
            if (this.token.type === TokenType.OpenParen) {
                scriptFunction.openParen = this.parseToken(TokenType.OpenParen);
                const parameters = new ScriptList();
                let hasTripleDot = false;
                let hasOptionals = false;
                let isFirst = true;

                while (true) {
                    if (this.token.type === TokenType.CloseParen) {
                        scriptFunction.closeParen = this.parseToken(TokenType.CloseParen);
                        scriptFunction.span.end = scriptFunction.closeParen.span.end;
                        break;
                    }

                    if (!isFirst) {
                        if (this.token.type === TokenType.Comma) {
                            if (this.isKeepTrivia) this.pushTokenToTrivia();
                            this.nextToken();
                            if (this.isKeepTrivia) this.flushTriviasToLastTerminal();
                        } else {
                            this.logError(this.token, "Expecting a comma to separate arguments in a function call.");
                        }
                    }
                    isFirst = false;

                    if (this.isStartOfExpression()) {
                        const parameter = this.open(new ScriptParameter());
                        const arg = this.expectAndParseVariable(scriptFunction);

                        if (!(arg instanceof ScriptVariableGlobal)) {
                            if (arg === null) break;
                            // C# checks Global vs Local strictly. We allow standard var for now.
                            // this.logError(arg.span, "Expecting only a simple name parameter for a function");
                        }

                        parameter.name = arg;

                        if (this.token.type === TokenType.Equal) {
                            if (hasTripleDot) {
                                this.logError(arg.span, "Cannot declare an optional parameter after a variable parameter (`...`).");
                            }
                            hasOptionals = true;
                            parameter.equalOrTripleDotToken = new ScriptToken(TokenType.Equal);
                            this.expectAndParseTokenTo(parameter.equalOrTripleDotToken, TokenType.Equal);

                            const defaultValue = this.expectAndParseExpression(parameter);
                            if (defaultValue instanceof ScriptLiteral) {
                                parameter.defaultValue = defaultValue;
                                parameter.span.end = defaultValue.span.end;
                            } else {
                                this.logError(arg.span, "Expecting only a literal for an optional parameter value.");
                            }
                        } else if (this.token.type === TokenType.TripleDot) {
                            if (hasTripleDot) {
                                this.logError(arg.span, "Cannot declare multiple variable parameters.");
                            }
                            hasTripleDot = true;
                            hasOptionals = true;
                            parameter.equalOrTripleDotToken = new ScriptToken(TokenType.TripleDot);
                            this.expectAndParseTokenTo(parameter.equalOrTripleDotToken, TokenType.TripleDot);
                            parameter.span.end = parameter.equalOrTripleDotToken.span.end;
                        } else if (hasOptionals) {
                            this.logError(arg.span, "Cannot declare a normal parameter after an optional parameter.");
                        }

                        this.close(parameter);
                        parameters.add(parameter);
                        scriptFunction.span.end = parameter.span.end;
                    } else {
                        this.logError(this.token, "Expecting an expression for argument function calls instead of this token.");
                        break;
                    }
                }

                if (!scriptFunction.closeParen) {
                    this.logError(this.token, "Expecting a closing parenthesis for a function call.");
                }

                scriptFunction.parameters = parameters;
            }

            this.expectEndOfStatement();
            // Anonymous functions don't expect EOS after 'end'
            scriptFunction.body = this.parseBlockStatement(scriptFunction, !isAnonymous);

        } finally {
            this.expressionLevel = previousExpressionLevel;
        }

        return this.close(scriptFunction);
    },

    parseImportStatement() {
        const importStatement = this.open(new ScriptImportStatement());
        this.expectAndParseKeywordTo(importStatement.importKeyword);
        importStatement.expression = this.expectAndParseExpression(importStatement);
        this.expectEndOfStatement();
        return this.close(importStatement);
    },

    parseReadOnlyStatement() {
        const readOnlyStatement = this.open(new ScriptReadOnlyStatement());
        this.expectAndParseKeywordTo(readOnlyStatement.readOnlyKeyword);
        readOnlyStatement.variable = this.expectAndParseVariable(readOnlyStatement);
        this.expectEndOfStatement();
        return this.close(readOnlyStatement);
    },

    parseReturnStatement() {
        const ret = this.open(new ScriptReturnStatement());
        this.expectAndParseKeywordTo(ret.retKeyword);
        if (this.isStartOfExpression()) {
            ret.expression = this.parseExpression(ret);
        }
        this.expectEndOfStatement();
        return this.close(ret);
    },

    parseWhileStatement() {
        const whileStatement = this.open(new ScriptWhileStatement());
        this.expectAndParseKeywordTo(whileStatement.whileKeyword);
        whileStatement.condition = this.expectAndParseExpression(whileStatement, null, 0, null, 'Default', false); // allowAssignment: false

        if (this.expectEndOfStatement()) {
            whileStatement.body = this.parseBlockStatement(whileStatement);
        }
        return this.close(whileStatement);
    },

    parseWithStatement() {
        const withStatement = this.open(new ScriptWithStatement());
        this.expectAndParseKeywordTo(withStatement.withKeyword);
        withStatement.name = this.expectAndParseExpression(withStatement);

        if (this.expectEndOfStatement()) {
            withStatement.body = this.parseBlockStatement(withStatement);
        }
        return this.close(withStatement);
    },

    parseWrapStatement() {
        const wrapStatement = this.open(new ScriptWrapStatement());
        this.expectAndParseKeywordTo(wrapStatement.wrapKeyword);
        wrapStatement.target = this.expectAndParseExpression(wrapStatement);

        if (this.expectEndOfStatement()) {
            wrapStatement.body = this.parseBlockStatement(wrapStatement);
        }
        return this.close(wrapStatement);
    },

    checkNotInCase(parent, token) {
        if (parent instanceof ScriptCaseStatement) {
            this.logError(token, `Unexpected statement/expression \`${this.getAsTextForLog(token)}\` in the body of a \`case\` statement. Only \`when\`/\`else\` are expected.`);
        }
    },

    fixRawStatementAfterFrontMatter(page) {
        const body = page.body;
        if (body && body.statements.length > 0) {
            const first = body.statements.get(0);
            if (first instanceof ScriptRawStatement && first.text) {
                // Trim start
                first.text = first.text.replace(/^\s+/, '');
            }
        }
    },

    isScribanKeyword(text) {
        const keywords = [
            "if", "else", "end", "for", "case", "when", "while",
            "break", "continue", "func", "import", "readonly",
            "with", "capture", "ret", "wrap", "do"
        ];
        return keywords.includes(text);
    }
};