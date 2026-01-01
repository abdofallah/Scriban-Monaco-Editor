import { TokenType } from './TokenType.js';
import { ScriptUnaryOperator } from '../syntax/ScriptUnaryOperator.js';
import { ScriptVariable } from '../syntax/expressions/ScriptVariable.js';
import { ScriptToken } from '../syntax/ScriptToken.js';
import { ScriptBinaryExpression } from '../syntax/expressions/ScriptBinaryExpression.js';
import { ScriptUnaryExpression } from '../syntax/expressions/ScriptUnaryExpression.js';
import { ScriptIncrementDecrementExpression } from '../syntax/expressions/ScriptIncrementDecrementExpression.js';
import { ScriptAssignExpression } from '../syntax/expressions/ScriptAssignExpression.js';
import { ScriptMemberExpression } from '../syntax/expressions/ScriptMemberExpression.js';
import { ScriptIsEmptyExpression } from '../syntax/expressions/ScriptIsEmptyExpression.js';
import { ScriptIndexerExpression } from '../syntax/expressions/ScriptIndexerExpression.js';
import { ScriptFunctionCall } from '../syntax/expressions/ScriptFunctionCall.js';
import { ScriptPipeCall } from '../syntax/expressions/ScriptPipeCall.js';
import { ScriptNamedArgument } from '../syntax/expressions/ScriptNamedArgument.js';
import { ScriptConditionalExpression } from '../syntax/expressions/ScriptConditionalExpression.js';
import { ScriptNestedExpression } from '../syntax/expressions/ScriptNestedExpression.js';
import { ScriptArrayInitializerExpression } from '../syntax/expressions/ScriptArrayInitializerExpression.js';
import { ScriptObjectInitializerExpression, ScriptObjectMember } from '../syntax/expressions/ScriptObjectInitializerExpression.js';
import { ScriptInterpolatedStringExpression } from '../syntax/expressions/ScriptInterpolatedStringExpression.js';
import { ScriptInterpolatedExpression } from '../syntax/expressions/ScriptInterpolatedExpression.js';
import { ScriptAnonymousFunction } from '../syntax/expressions/ScriptAnonymousFunction.js';
import { ScribanFunctions } from '../scriban-definitions.js';
import { ScriptBinaryOperator } from '../syntax/ScriptBinaryOperator.js';
import { ScriptLiteral } from '../syntax/expressions/ScriptLiteral.js';
import { Types } from '../scriban-definitions.js';

export const ParseExpressionMode = {
    Default: 'Default',
    DefaultNoNamedArgument: 'DefaultNoNamedArgument',
    BasicExpression: 'BasicExpression',
    WhenExpression: 'WhenExpression'
};

const PrecedenceOfAdd = 100;
const PrecedenceOfMultiply = 110;

export const ParserExpressionsMixin = {

    // =========================================================================
    // Core Expression Entry Points
    // =========================================================================

    /**
     * Parses an expression that might be a simple variable, literal, or string.
     * Used often in Object Initializers keys.
     */
    parseExpressionAsVariableOrStringOrExpression(parentNode) {
        switch (this.token.type) {
            case TokenType.Identifier:
            case TokenType.IdentifierSpecial:
                return this.parseVariable();
            case TokenType.String:
                return this.parseString();
            case TokenType.BeginInterpolatedString:
            case TokenType.InterpolatedString:
                return this.parseInterpolatedString();
            case TokenType.VerbatimString:
                return this.parseVerbatimString();
            default:
                return this.parseExpression(parentNode);
        }
    },

    /**
     * THE CORE EXPRESSION PARSER
     * Implements "Precedence Climbing" to handle operator priority correctly.
     * 
     * @param {ScriptNode} parentNode - The parent AST node
     * @param {ScriptExpression} parentExpression - Used for recursive calls
     * @param {number} precedence - The current precedence level
     * @param {string} mode - ParseExpressionMode
     * @param {boolean} allowAssignment - Whether '=' is allowed here
     */
    parseExpression(parentNode, parentExpression = null, precedence = 0, mode = ParseExpressionMode.Default, allowAssignment = true) {
        this.expressionLevel++;
        const expressionDepthBeforeEntering = this.expressionDepth;
        const enteringPrecedence = precedence;

        // Override mode
        const originalMode = mode;
        mode = mode === ParseExpressionMode.WhenExpression ? ParseExpressionMode.Default : mode;

        this.enterExpression();

        try {
            let functionCall = null;
            let leftOperand = null;
            let isLeftOperandClosed = false;

            // Loop to emulate C# 'goto parseExpression'
            let parsingLoop = true;
            while (parsingLoop) {
                parsingLoop = false;

                // -------------------------------------------------------------
                // 1. Parse Left Operand
                // -------------------------------------------------------------
                if (!leftOperand) {
                    switch (this.token.type) {
                        case TokenType.Identifier:
                        case TokenType.IdentifierSpecial:
                            leftOperand = this.parseVariable();

                            // Liquid compatibility: allow colon after tag in pipe
                            if (this.isLiquid && parentNode instanceof ScriptPipeCall && this.token.type === TokenType.Colon) {
                                this.nextToken();
                            }

                            // Block Delegate $$ check
                            if (leftOperand instanceof ScriptVariable && leftOperand.baseName === '$') {
                                if (this.expressionLevel > 1) {
                                    this.logError("Cannot use block delegate $$ in a nested expression");
                                }
                            }
                            break;
                        case TokenType.Integer: leftOperand = this.parseInteger(); break;
                        case TokenType.HexaInteger: leftOperand = this.parseHexaInteger(); break;
                        case TokenType.BinaryInteger: leftOperand = this.parseBinaryInteger(); break;
                        case TokenType.Float: leftOperand = this.parseFloat(); break;
                        case TokenType.String: leftOperand = this.parseString(); break;
                        case TokenType.ImplicitString: leftOperand = this.parseImplicitString(); break;
                        case TokenType.BeginInterpolatedString:
                        case TokenType.InterpolatedString: leftOperand = this.parseInterpolatedString(); break;
                        case TokenType.ContinuationInterpolatedString: leftOperand = this.parseInterpolatedStringPart(); break;
                        case TokenType.VerbatimString: leftOperand = this.parseVerbatimString(); break;
                        case TokenType.OpenParen: leftOperand = this.parseParenthesis(); break;
                        case TokenType.OpenBrace: leftOperand = this.parseObjectInitializer(); break;
                        case TokenType.OpenInterpolatedBrace: leftOperand = this.parseInterpolatedExpression(); break;
                        case TokenType.OpenBracket: leftOperand = this.parseArrayInitializer(); break;
                        case TokenType.DoublePlus:
                        case TokenType.DoubleMinus: leftOperand = this.parseIncrementDecrementExpression(); break;
                        default:
                            if (this.isStartingAsUnaryExpression()) {
                                leftOperand = this.parseUnaryExpression();
                            }
                            break;
                    }
                }

                if (!leftOperand) {
                    // Logic to handle unexpected token or error logging
                    if (functionCall) {
                        this.logError(`Unexpected token \`${this.getAsTextForLog(this.token)}\` while parsing function call`);
                    } else {
                        this.logError(`Unexpected token \`${this.getAsTextForLog(this.token)}\` while parsing expression`);
                    }
                    return null;
                }

                let hasAnonymousFunction = leftOperand instanceof ScriptAnonymousFunction;

                // -------------------------------------------------------------
                // 2. Right Operand Loop
                // -------------------------------------------------------------
                while (!hasAnonymousFunction) {
                    // Interpolation exit checks
                    if (this.token.type === TokenType.EndingInterpolatedString ||
                        this.token.type === TokenType.CloseInterpolatedBrace ||
                        this.token.type === TokenType.ContinuationInterpolatedString ||
                        this.token.type === TokenType.OpenInterpolatedBrace) {
                        break;
                    }

                    if (this.isLiquid && this.token.type === TokenType.Comma && functionCall) {
                        this.nextToken();
                    }

                    // Member Access (.prop)
                    if (this.token.type === TokenType.Dot || (!this.isLiquid && this.token.type === TokenType.QuestionDot)) {
                        const nextT = this.peekToken();
                        if (nextT.type === TokenType.Identifier) {
                            const dotToken = this.parseToken(this.token.type);
                            const currentAsText = this.getAsText(this.token);

                            // .empty? / .blank? check
                            if ((currentAsText === "empty" || currentAsText === "blank") && this.peekToken().type === TokenType.Question) {
                                const emptyExp = this.open(new ScriptIsEmptyExpression());
                                emptyExp.span = leftOperand.span; // approx start
                                emptyExp.dotToken = dotToken;
                                emptyExp.member = this.parseVariable();
                                this.expectAndParseTokenTo(emptyExp.questionToken, TokenType.Question);
                                emptyExp.target = leftOperand;
                                leftOperand = this.close(emptyExp);
                            } else {
                                const memberExp = this.open(new ScriptMemberExpression());
                                memberExp.span = leftOperand.span;
                                memberExp.dotToken = dotToken;
                                memberExp.target = leftOperand;

                                // Propagate ?.
                                if (leftOperand instanceof ScriptMemberExpression &&
                                    leftOperand.dotToken &&
                                    leftOperand.dotToken.tokenType === TokenType.QuestionDot) {
                                    dotToken.tokenType = TokenType.QuestionDot;
                                }

                                memberExp.member = this.parseVariable();
                                leftOperand = this.close(memberExp);
                            }
                        } else {
                            this.logError(nextT, "The dot operator is expected to be followed by a plain identifier");
                            return leftOperand;
                        }
                        continue;
                    }

                    // Double Plus/Minus (Post-fix)
                    if (this.token.type === TokenType.DoublePlus || this.token.type === TokenType.DoubleMinus) {
                        const op = this.token;
                        if (!(leftOperand instanceof ScriptVariable || leftOperand instanceof ScriptMemberExpression || leftOperand instanceof ScriptIndexerExpression)) {
                            this.logError("The operand of an increment or decrement operator must be a variable, property or indexer");
                        }
                        const unary = this.open(new ScriptIncrementDecrementExpression());
                        unary.span = leftOperand.span;
                        unary.right = leftOperand; // It's post-fix, so leftOperand is the target
                        unary.operatorToken = this.parseToken(op.type);
                        unary.operator = op.type === TokenType.DoublePlus ? ScriptUnaryOperator.Increment : ScriptUnaryOperator.Decrement;
                        unary.post = true;
                        leftOperand = this.close(unary);
                        continue; // C# does not break here, but usually it consumes
                    }

                    // Indexer [x]
                    if (this.token.type === TokenType.OpenBracket &&
                        (leftOperand instanceof ScriptVariable || leftOperand instanceof ScriptMemberExpression ||
                            leftOperand instanceof ScriptIndexerExpression || leftOperand instanceof ScriptFunctionCall ||
                            leftOperand instanceof ScriptLiteral) &&
                        !this.isPreviousCharWhitespace()) {

                        const indexer = this.open(new ScriptIndexerExpression());
                        indexer.span = leftOperand.span;
                        indexer.target = leftOperand;
                        this.expectAndParseTokenTo(indexer.openBracket, TokenType.OpenBracket);
                        indexer.index = this.expectAndParseExpression(indexer, functionCall, 0, "Expecting <index_expression>");
                        this.expectAndParseTokenTo(indexer.closeBracket, TokenType.CloseBracket);
                        leftOperand = this.close(indexer);
                        continue;
                    }

                    if (mode === ParseExpressionMode.BasicExpression) break;

                    // Named Argument (Independent: arg: val)
                    // This logic handles naming args inside a function call sequence
                    if (mode !== ParseExpressionMode.DefaultNoNamedArgument && this.token.type === TokenType.Colon) {
                        if (!(leftOperand instanceof ScriptVariable)) {
                            this.logError("Expecting a simple variable before `:` for named argument");
                            break;
                        }
                        const namedArg = this.open(new ScriptNamedArgument());
                        namedArg.name = leftOperand;
                        namedArg.colonToken = this.parseToken(TokenType.Colon);
                        namedArg.value = this.expectAndParseExpression(parentNode);
                        this.close(namedArg);
                        leftOperand = namedArg;
                        break; // Consumed
                    }

                    // Compound Assignment (+=)
                    const compoundOp = this.tryGetCompoundAssignmentOperator();
                    if (compoundOp) {
                        const assign = this.open(new ScriptAssignExpression());
                        assign.span.start = leftOperand.span.start;
                        assign.equalToken = compoundOp.scriptToken;
                        this.expectAndParseTokenTo(assign.equalToken, compoundOp.tokenType);
                        assign.target = leftOperand; // TransformKeyword logic?
                        assign.value = this.expectAndParseExpression(assign, parentExpression);
                        leftOperand = this.close(assign);
                        break;
                    }

                    // Binary Operators
                    const binOp = this.tryBinaryOperator() || (this.isLiquid && this.tryLiquidBinaryOperator());
                    if (binOp) {
                        if (originalMode === ParseExpressionMode.WhenExpression && binOp.op === ScriptBinaryOperator.Or) break;

                        if (binOp.precedence <= precedence) {
                            if (enteringPrecedence === 0) {
                                precedence = enteringPrecedence;
                                continue;
                            }
                            break;
                        }

                        this.enterExpression();
                        const binExp = this.open(new ScriptBinaryExpression());
                        binExp.span = leftOperand.span;
                        binExp.left = leftOperand;
                        binExp.operator = binOp.op;

                        // Parse operator
                        if (this.isLiquid && this.token.type === TokenType.Identifier) {
                            const opToken = new ScriptToken(TokenType.Identifier, this.getAsText(this.token));
                            this.expectAndParseTokenTo(opToken, TokenType.Identifier);
                            binExp.operatorToken = opToken;
                        } else {
                            binExp.operatorToken = this.parseToken(this.token.type);
                        }

                        binExp.right = this.expectAndParseExpression(binExp, functionCall || parentExpression, binOp.precedence, null, mode);
                        leftOperand = this.close(binExp);
                        continue;
                    }

                    // Conditional (? :)
                    if (!this.isLiquid && this.token.type === TokenType.Question) {
                        if (precedence > 0) break;
                        if (functionCall) {
                            if (leftOperand) {
                                functionCall.arguments.add(leftOperand);
                            }
                            this.validateFunctionCall(functionCall); // VALIDATE BEFORE CLOSE
                            this.close(functionCall);
                            leftOperand = functionCall;
                            functionCall = null;
                        }
                        const cond = this.open(new ScriptConditionalExpression());
                        cond.span = leftOperand.span;
                        cond.condition = leftOperand;
                        this.expectAndParseTokenTo(cond.questionToken, TokenType.Question);
                        cond.thenValue = this.expectAndParseExpression(cond, null, 0, ParseExpressionMode.DefaultNoNamedArgument);
                        this.expectAndParseTokenTo(cond.colonToken, TokenType.Colon);
                        cond.elseValue = this.expectAndParseExpression(cond, null, 0, ParseExpressionMode.DefaultNoNamedArgument);
                        leftOperand = this.close(cond);
                        break;
                    }

                    // ---------------------------------------------------------
                    // Function Calls (Implicit & Explicit) & Named Arg Blocks
                    // ---------------------------------------------------------
                    if (this.isStartOfExpression()) {
                        if (parentExpression) break;

                        // 1. Check for Named Argument Sequence (func a:1 b:2)
                        // This block ensures we stay inside the expression loop to consume pipes after named args.
                        const isNamedArgStart = !this.isScientific &&
                            this.token.type === TokenType.Identifier &&
                            // Check if parent is container OR next is Colon
                            (parentNode.addParameter || this.peekToken().type === TokenType.Colon);

                        if (isNamedArgStart) {
                            if (!functionCall) {
                                functionCall = this.open(new ScriptFunctionCall());
                                functionCall.target = leftOperand;
                                functionCall.span.start = leftOperand.span.start;
                            } else {
                                if (leftOperand) {
                                    functionCall.arguments.add(leftOperand);
                                }
                            }
                            // Close leftOperand as it is now part of the function call structure
                            this.close(leftOperand);
                            isLeftOperandClosed = true;

                            while (true) {
                                // Break if not Identifier or not followed by Colon (unless container)
                                if (this.token.type !== TokenType.Identifier ||
                                    (!parentNode.addParameter && this.peekToken().type !== TokenType.Colon)) {
                                    break;
                                }

                                const param = this.open(new ScriptNamedArgument());
                                param.name = this.parseVariable();

                                if (parentNode.addParameter) {
                                    // Special case for capture/include/etc which act as containers
                                    parentNode.addParameter(this.close(param));
                                } else {
                                    functionCall.arguments.add(param);
                                }

                                if (this.token.type === TokenType.Colon) {
                                    param.colonToken = this.parseToken(TokenType.Colon);
                                    param.value = this.expectAndParseExpression(parentNode, null, 0, null, ParseExpressionMode.BasicExpression);
                                    if (param.value) param.span.end = param.value.span.end;
                                    this.close(param);
                                }

                                if (functionCall) {
                                    functionCall.span.end = param.span.end;
                                    if (param.value instanceof ScriptAnonymousFunction) break;
                                }
                            }

                            // After named args, check if we continue expression (implicit positional args)
                            // or if we hit a pipe/end.
                            if (parentNode.addParameter || !this.isStartOfExpression()) {
                                if (functionCall) {
                                    leftOperand = functionCall;
                                    functionCall = null;
                                }

                                if (this.isCurrentPipeOrExpressionContinuation()) {
                                    continue; // Go to Pipe logic
                                }
                                break; // Done with expression
                            }
                            // Else mix of named and positional `func a:1 b` -> Loop back
                            parsingLoop = true;
                            leftOperand = null;
                            break; // Break inner, loop outer
                        }

                        // 2. Explicit Call `func(a,b)`
                        const isLikelyExplicit = this.token.type === TokenType.OpenParen && !this.isPreviousCharWhitespace();
                        if (!functionCall || isLikelyExplicit) {

                            // SEMANTIC CHECK FOR IMPLICIT CALLS
                            // If we are about to start an implicit call (no parens), check if the target is actually callable.
                            if (!isLikelyExplicit && !functionCall && leftOperand) {
                                const name = this.getQualifiedName(leftOperand);
                                if (name) {
                                    // 1. Check if it is a known built-in function
                                    const isBuiltin = !!ScribanFunctions[name];

                                    // 2. Check context variables
                                    const ctxVar = this.contextVariables.find(v => v.path === name);

                                    // If it is a known variable, BUT NOT a function, and NOT a built-in
                                    // Then this is likely a missing semicolon: `if is_vip name`
                                    if (ctxVar && !isBuiltin && ctxVar.type !== Types.Function && ctxVar.type !== Types.Any) {
                                        this.logError(this.token, `Variable \`${name}\` is of type \`${ctxVar.type}\` and cannot be used as a function. Did you forget a ';' or NewLine before \`${this.getAsText(this.token)}\`?`);
                                        // Stop parsing this expression. 
                                        // This leaves 'leftOperand' as the result, and the current token (argument) is handled by the statement parser (which will flag it as unexpected if no semicolon follows).
                                        break;
                                    }
                                }
                            }
                            // [END FIX]

                            const pendingFn = functionCall;
                            functionCall = this.open(new ScriptFunctionCall());
                            functionCall.target = leftOperand;

                            if (this.isLiquid && this.options.liquidFunctionsToScriban) {
                                // Transform logic omitted for brevity
                            }

                            if (isLikelyExplicit) {
                                functionCall.explicitCall = true;
                                this.expectAndParseTokenTo(functionCall.openParent, TokenType.OpenParen);
                                let isFirst = true;
                                while (true) {
                                    if (this.token.type === TokenType.CloseParen) {
                                        this.expectAndParseTokenTo(functionCall.closeParen, TokenType.CloseParen);
                                        break;
                                    }
                                    if (!isFirst) {
                                        if (this.token.type === TokenType.Comma) {
                                            if (this.isKeepTrivia) this.pushTokenToTrivia();
                                            this.nextToken();
                                            if (this.isKeepTrivia) this.flushTriviasToLastTerminal();
                                        } else {
                                            this.logError(this.token, "Expecting comma");
                                        }
                                    }
                                    isFirst = false;
                                    if (this.isStartOfExpression()) {
                                        const arg = this.parseExpression(functionCall);
                                        // Guard against null if expression parsing failed
                                        if (arg) {
                                            functionCall.arguments.add(arg);
                                        }
                                    } else {
                                        this.logError(this.token, "Expecting argument expression");
                                        break;
                                    }
                                }

                                this.validateFunctionCall(functionCall);

                                leftOperand = this.close(functionCall);
                                functionCall = pendingFn;
                                continue;
                            }
                        } else {
                            // 3. Implicit Call Accumulation `func a`
                            if (leftOperand) {
                                functionCall.arguments.add(leftOperand);
                            }
                            if (leftOperand instanceof ScriptAnonymousFunction) break;
                        }

                        // "Goto parseExpression" logic for next arg
                        parsingLoop = true;
                        leftOperand = null;
                        break;
                    }

                    if (enteringPrecedence > 0) break;

                    // Fix for `1 | math.abs` (no args) -> Turn `math.abs` into call
                    if (!this.isScientific && parentNode instanceof ScriptPipeCall && !functionCall &&
                        leftOperand instanceof ScriptVariable /* IScriptVariablePath */) {
                        const newCall = this.open(new ScriptFunctionCall());
                        newCall.span = leftOperand.span;
                        newCall.target = leftOperand;
                        leftOperand = newCall; // Don't close yet? 
                        // C#: leftOperand = funcCall; (Open was implied by object creation)
                    }

                    // Pipes
                    if (this.isCurrentPipeOrExpressionContinuation()) {
                        if (functionCall) {
                            if (leftOperand) {
                                functionCall.arguments.add(leftOperand);
                            }
                            this.validateFunctionCall(functionCall, (parentNode instanceof ScriptPipeCall) ? parentNode.from : null); // Validate before pipe
                            leftOperand = this.close(functionCall);
                            functionCall = null;
                        }

                        const pipe = this.open(new ScriptPipeCall());
                        if (leftOperand) pipe.span.start = leftOperand.span.start;
                        pipe.from = leftOperand;
                        this.allowNewLineLevel++;
                        pipe.pipeToken = this.parseToken(this.token.type);
                        this.allowNewLineLevel--;
                        pipe.to = this.expectAndParseExpression(pipe);

                        // no need to validate the function here anymore, the parse expression handles it
                        if (!pipe.to) {
                            this.logError(pipe.pipeToken, `Pipe destination must be a function or variable.`);
                        }

                        return this.close(pipe);
                    }

                    break;
                } // End inner loop

                if (parsingLoop) continue;

                if (functionCall) {
                    if (leftOperand) {
                        functionCall.arguments.add(leftOperand);
                    }
                    this.validateFunctionCall(functionCall, (parentNode instanceof ScriptPipeCall) ? parentNode.from : null);
                    return this.close(functionCall);
                }

                // Validate parameterless calls that look like variables
                // e.g. {{ string.append }} -> 0 args, expects 2.
                if (leftOperand instanceof ScriptMemberExpression || leftOperand instanceof ScriptVariable) {
                    const funcName = this.getQualifiedName(leftOperand);
                    if (funcName && ScribanFunctions[funcName]) {
                        // It's a known function used without parens or args
                        this.validateFunctionArguments(funcName, [], (parentNode instanceof ScriptPipeCall) ? parentNode.from : null);
                    }
                }
                return isLeftOperandClosed ? leftOperand : this.close(leftOperand);
            }
        } finally {
            this.leaveExpression();
            this.expressionDepth = expressionDepthBeforeEntering;
            this.expressionLevel--;
        }
    },

    // =========================================================================
    // Validation Logic (Editor Specific)
    // =========================================================================

    /**
     * Resolves names from Variable or MemberExpression (e.g. "string.append")
     */
    getQualifiedName(node) {
        if (!node) return null;
        if (node instanceof ScriptVariable) {
            return node.name;
        }
        if (node instanceof ScriptMemberExpression) {
            const targetName = this.getQualifiedName(node.target);
            const memberName = node.member ? node.member.name : null;
            if (targetName && memberName) {
                return `${targetName}.${memberName}`;
            }
        }
        return null;
    },

    /**
     * Validates a FunctionCall node.
     * @param {ScriptFunctionCall} node 
     * @param {ScriptNode} [implicitPipeArg] 
     */
    validateFunctionCall(node, implicitPipeArg = null) {
        if (!node) return;
        const funcName = this.getQualifiedName(node.target);

        const argsArray = [];
        for (const arg of node.arguments) argsArray.push(arg);

        this.validateFunctionArguments(funcName, argsArray, implicitPipeArg);
    },

    /**
     * Validates function arguments against ScribanDefinitions.
     * @param {string} funcName - Function name (e.g. "string.slice")
     * @param {ScriptList} argsList - List of explicit arguments
     * @param {ScriptNode} implicitPipeArg - The LHS of a pipe (if applicable)
     */
    validateFunctionArguments(funcName, argsList, implicitPipeArg) {
        // Strip $ if present (local var function) - though definitions usually don't have $
        const cleanName = funcName.startsWith('$') ? funcName.substring(1) : funcName;

        const funcDef = ScribanFunctions[cleanName];
        if (!funcDef) return; // Custom or unknown function, skip validation

        const providedCount = argsList.length + (implicitPipeArg ? 1 : 0);

        // 1. Check Min Arguments
        const minArgs = funcDef.args.filter(a => !a.optional).length;
        if (providedCount < minArgs) {
            this.logError(this.currentSpan, `Function \`${cleanName}\` expects at least ${minArgs} arguments, but got ${providedCount}.`);
        }

        // 2. Check Max Arguments
        // Some functions might be variadic (not explicitly marked in our current defs, but usually max is strict)
        const maxArgs = funcDef.args.length;
        if (providedCount > maxArgs) {
            this.logError(this.currentSpan, `Function \`${cleanName}\` expects at most ${maxArgs} arguments, but got ${providedCount}.`);
        }

        // 3. Type Checking
        // Combine all args into one list for checking
        const allArgs = [];
        if (implicitPipeArg) allArgs.push(implicitPipeArg);
        allArgs.push(...argsList);

        for (let i = 0; i < allArgs.length; i++) {
            if (i >= funcDef.args.length) break; // Don't check extra args if max exceeded

            const expectedTypes = funcDef.args[i].type; // Array of strings e.g. ['string', 'number']
            const argNode = allArgs[i];
            const actualType = this.inferNodeType(argNode);

            if (actualType !== Types.Any && !this.isTypeCompatible(actualType, expectedTypes)) {
                const expectedStr = expectedTypes.join(' or ');
                // Only log if we are reasonably sure (not Any)
                this.logError(argNode.span, `Argument ${i + 1} for \`${cleanName}\` expects type [${expectedStr}], but got [${actualType}].`);
            }
        }
    },

    // =========================================================================
    // Helpers
    // =========================================================================

    inferNodeType(node) {
        if (!node) return Types.Any;

        // Literal Checks
        if (node instanceof ScriptLiteral) {
            if (typeof node.value === 'string') return Types.String;
            if (typeof node.value === 'number') return Types.Number;
            if (typeof node.value === 'boolean') return Types.Boolean;
        }

        if (node instanceof ScriptFunctionCall) {
            const functionData = ScribanFunctions[this.getQualifiedName(node.target)];
            if (functionData) {
                return functionData.returnType;
            }
        }

        // Structure Checks
        if (node instanceof ScriptArrayInitializerExpression) return Types.Array;
        if (node instanceof ScriptObjectInitializerExpression) return Types.Object;
        if (node instanceof ScriptInterpolatedStringExpression) return Types.String;
        if (node instanceof ScriptBinaryExpression) {
            // String + anything = String
            // Number + Number = Number
            // For now, return Any to avoid false positives
        }

        // Variable / unknown
        return Types.Any;
    },

    isTypeCompatible(actual, expectedList) {
        if (actual === Types.Any) return true;
        if (expectedList.includes(Types.Any)) return true;
        return expectedList.includes(actual);
    },

    enterExpression() {
        this.expressionDepth++;
        if (this.options.expressionDepthLimit && !this.isExpressionDepthLimitReached && this.expressionDepth > this.options.expressionDepthLimit) {
            this.logError(this.previous, `The statement depth limit \`${this.options.expressionDepthLimit}\` was reached when parsing this statement`);
            this.isExpressionDepthLimitReached = true;
        }
    },

    leaveExpression() {
        this.expressionDepth--;
    },

    isStartOfExpression() {
        if (this.isStartingAsUnaryExpression()) return true;

        switch (this.token.type) {
            case TokenType.Identifier:
            case TokenType.IdentifierSpecial:
            case TokenType.Integer:
            case TokenType.HexaInteger:
            case TokenType.BinaryInteger:
            case TokenType.Float:
            case TokenType.String:
            case TokenType.BeginInterpolatedString:
            case TokenType.ContinuationInterpolatedString:
            case TokenType.EndingInterpolatedString:
            case TokenType.InterpolatedString:
            case TokenType.ImplicitString:
            case TokenType.VerbatimString:
            case TokenType.OpenParen:
            case TokenType.OpenBrace:
            case TokenType.OpenBracket:
                return true;
        }
        return false;
    },

    isStartingAsUnaryExpression() {
        switch (this.token.type) {
            case TokenType.Exclamation:
            case TokenType.Minus:
            case TokenType.Plus:
            case TokenType.Arroba:
            case TokenType.DoublePlus:
            case TokenType.DoubleMinus:
                return true;

            case TokenType.Caret:
            case TokenType.DoubleCaret:
                // Scientific mode caret logic
                if (this.isScientific && this.token.type === TokenType.DoubleCaret || !this.isScientific && this.token.type === TokenType.Caret) {
                    return true;
                }
                break;
        }
        return false;
    },

    /**
     * Tries to identify a binary operator from the current token.
     * @returns {{ op: string, precedence: number } | null}
     */
    tryBinaryOperator() {
        let op = ScriptBinaryOperator.None;
        let precedence = 0;

        switch (this.token.type) {
            case TokenType.Asterisk: op = ScriptBinaryOperator.Multiply; break;
            case TokenType.Divide: op = ScriptBinaryOperator.Divide; break;
            case TokenType.DoubleDivide: op = ScriptBinaryOperator.DivideRound; break;
            case TokenType.Plus: op = ScriptBinaryOperator.Add; break;
            case TokenType.Minus: op = ScriptBinaryOperator.Subtract; break;
            case TokenType.Percent: op = ScriptBinaryOperator.Modulus; break;
            case TokenType.DoubleLessThan: op = ScriptBinaryOperator.ShiftLeft; break;
            case TokenType.DoubleGreaterThan: op = ScriptBinaryOperator.ShiftRight; break;
            case TokenType.DoubleQuestion: op = ScriptBinaryOperator.EmptyCoalescing; break;
            case TokenType.QuestionExclamation: op = ScriptBinaryOperator.NotEmptyCoalescing; break;
            case TokenType.DoubleAmp: op = ScriptBinaryOperator.And; break;
            case TokenType.DoubleVerticalBar: op = ScriptBinaryOperator.Or; break;
            case TokenType.DoubleEqual: op = ScriptBinaryOperator.CompareEqual; break;
            case TokenType.ExclamationEqual: op = ScriptBinaryOperator.CompareNotEqual; break;
            case TokenType.Greater: op = ScriptBinaryOperator.CompareGreater; break;
            case TokenType.GreaterEqual: op = ScriptBinaryOperator.CompareGreaterOrEqual; break;
            case TokenType.Less: op = ScriptBinaryOperator.CompareLess; break;
            case TokenType.LessEqual: op = ScriptBinaryOperator.CompareLessOrEqual; break;
            case TokenType.DoubleDot: op = ScriptBinaryOperator.RangeInclude; break;
            case TokenType.DoubleDotLess: op = ScriptBinaryOperator.RangeExclude; break;
            default:
                if (this.isScientific) {
                    switch (this.token.type) {
                        case TokenType.Caret: op = ScriptBinaryOperator.Power; break;
                        case TokenType.Amp: op = ScriptBinaryOperator.BinaryAnd; break;
                        case TokenType.VerticalBar: op = ScriptBinaryOperator.BinaryOr; break;
                    }
                }
                break;
        }

        if (op !== ScriptBinaryOperator.None) {
            precedence = this.getDefaultBinaryOperatorPrecedence(op);
            return { op, precedence };
        }
        return null;
    },

    tryLiquidBinaryOperator() {
        let op = ScriptBinaryOperator.None;
        let precedence = 0;
        const text = this.getAsText(this.token);

        if (this.token.type !== TokenType.Identifier) return null;

        switch (text) {
            case "or": op = ScriptBinaryOperator.Or; break;
            case "and": op = ScriptBinaryOperator.And; break;
            case "contains": op = ScriptBinaryOperator.LiquidContains; break;
            case "startsWith": op = ScriptBinaryOperator.LiquidStartsWith; break;
            case "endsWith": op = ScriptBinaryOperator.LiquidEndsWith; break;
            case "hasKey": op = ScriptBinaryOperator.LiquidHasKey; break;
            case "hasValue": op = ScriptBinaryOperator.LiquidHasValue; break;
        }

        if (op !== ScriptBinaryOperator.None) {
            precedence = this.getDefaultBinaryOperatorPrecedence(op);
            return { op, precedence };
        }
        return null;
    },

    /**
     * Checks for compound assignment (+=, -=, etc)
     * @returns {{ token: ScriptToken, type: string } | null}
     */
    tryGetCompoundAssignmentOperator() {
        const type = this.token.type;
        let scriptToken = null;

        switch (type) {
            case TokenType.Equal: scriptToken = new ScriptToken(TokenType.Equal, '='); break;
            case TokenType.PlusEqual: scriptToken = new ScriptToken(TokenType.PlusEqual, '+='); break;
            case TokenType.MinusEqual: scriptToken = new ScriptToken(TokenType.MinusEqual, '-='); break;
            case TokenType.AsteriskEqual: scriptToken = new ScriptToken(TokenType.AsteriskEqual, '*='); break;
            case TokenType.DivideEqual: scriptToken = new ScriptToken(TokenType.DivideEqual, '/='); break;
            case TokenType.DoubleDivideEqual: scriptToken = new ScriptToken(TokenType.DoubleDivideEqual, '//='); break;
            case TokenType.PercentEqual: scriptToken = new ScriptToken(TokenType.PercentEqual, '%='); break;
        }

        if (scriptToken) {
            return { scriptToken, tokenType: type };
        }
        return null;
    },

    getDefaultBinaryOperatorPrecedence(op) {
        switch (op) {
            case ScriptBinaryOperator.EmptyCoalescing:
            case ScriptBinaryOperator.NotEmptyCoalescing:
                return 20;
            case ScriptBinaryOperator.Or:
                return 30;
            case ScriptBinaryOperator.And:
                return 40;
            case ScriptBinaryOperator.BinaryOr:
                return 50;
            case ScriptBinaryOperator.BinaryAnd:
                return 60;
            case ScriptBinaryOperator.CompareEqual:
            case ScriptBinaryOperator.CompareNotEqual:
                return 70;
            case ScriptBinaryOperator.CompareLess:
            case ScriptBinaryOperator.CompareLessOrEqual:
            case ScriptBinaryOperator.CompareGreater:
            case ScriptBinaryOperator.CompareGreaterOrEqual:
                return 80;
            case ScriptBinaryOperator.LiquidContains:
            case ScriptBinaryOperator.LiquidStartsWith:
            case ScriptBinaryOperator.LiquidEndsWith:
            case ScriptBinaryOperator.LiquidHasKey:
            case ScriptBinaryOperator.LiquidHasValue:
                return 90;
            case ScriptBinaryOperator.Add:
            case ScriptBinaryOperator.Subtract:
                return PrecedenceOfAdd; // 100
            case ScriptBinaryOperator.Multiply:
            case ScriptBinaryOperator.Divide:
            case ScriptBinaryOperator.DivideRound:
            case ScriptBinaryOperator.Modulus:
            case ScriptBinaryOperator.ShiftLeft:
            case ScriptBinaryOperator.ShiftRight:
                return PrecedenceOfMultiply; // 110
            case ScriptBinaryOperator.Power:
                return 120;
            case ScriptBinaryOperator.RangeInclude:
            case ScriptBinaryOperator.RangeExclude:
                return 130;
            default:
                return 0;
        }
    },

    getDefaultUnaryOperatorPrecedence(op) {
        switch (op) {
            case ScriptUnaryOperator.Not:
            case ScriptUnaryOperator.Negate:
            case ScriptUnaryOperator.Plus:
            case ScriptUnaryOperator.FunctionAlias:
            case ScriptUnaryOperator.FunctionParametersExpand:
                return 200;
            case ScriptUnaryOperator.Decrement:
            case ScriptUnaryOperator.Increment:
                return 210;
            default:
                return 0;
        }
    },

    parseParenthesis() {
        const expression = this.open(new ScriptNestedExpression());

        // Parse (
        this.expectAndParseTokenTo(expression.openParen, TokenType.OpenParen);

        // Parse Inner Expression
        expression.expression = this.expectAndParseExpression(expression);

        // Parse )
        if (this.token.type === TokenType.CloseParen) {
            this.expectAndParseTokenTo(expression.closeParen, TokenType.CloseParen);
        } else {
            this.logError(this.token, `Invalid token \`${this.getAsTextForLog(this.token)}\`. Expecting a closing \`)\`.`);
        }

        return this.close(expression);
    },

    parseArrayInitializer() {
        const scriptArray = this.open(new ScriptArrayInitializerExpression());

        // Allow newlines inside [ ... ]
        this.allowNewLineLevel++;

        // Parse [
        this.expectAndParseTokenTo(scriptArray.openBracketToken, TokenType.OpenBracket);

        let expectingEndOfInitializer = false;

        while (true) {
            if (this.token.type === TokenType.CloseBracket) {
                break;
            }

            if (!expectingEndOfInitializer) {
                const expression = this.expectAndParseExpression(scriptArray);
                if (!expression) {
                    break;
                }
                scriptArray.values.add(expression);

                if (this.token.type === TokenType.Comma) {
                    if (this.isKeepTrivia) {
                        this.pushTokenToTrivia();
                    }
                    this.nextToken(); // Consume comma
                    if (this.isKeepTrivia) {
                        this.flushTriviasToLastTerminal();
                    }
                } else {
                    expectingEndOfInitializer = true;
                }
            } else {
                break;
            }
        }

        this.allowNewLineLevel--;

        // Parse ]
        this.expectAndParseTokenTo(scriptArray.closeBracketToken, TokenType.CloseBracket);

        return this.close(scriptArray);
    },

    parseObjectInitializer() {
        const scriptObject = this.open(new ScriptObjectInitializerExpression());

        this.allowNewLineLevel++;
        this.expectAndParseTokenTo(scriptObject.openBrace, TokenType.OpenBrace);

        let expectingEndOfInitializer = false;
        let hasErrors = false;

        while (true) {
            if (this.token.type === TokenType.CloseBrace) {
                break;
            }

            // Expecting Identifier or String as key
            if (!expectingEndOfInitializer && (this.token.type === TokenType.Identifier || this.isStringToken(this.token.type))) {
                const objectMember = this.open(new ScriptObjectMember());

                // Parse Key
                const variableOrLiteral = this.parseExpressionAsVariableOrStringOrExpression(scriptObject);

                // Validation of Key
                let isValidKey = false;
                if (variableOrLiteral instanceof ScriptVariable) {
                    // C# Check: must be Global scope (simple identifier)
                    // In JS port, we accept it, but strict check would look at scope
                    isValidKey = true;
                } else if (variableOrLiteral instanceof ScriptLiteral) {
                    if (typeof variableOrLiteral.value === 'string') {
                        isValidKey = true;
                    }
                }

                if (!isValidKey) {
                    hasErrors = true;
                    this.logError(objectMember, "Unexpected member type for object initializer name");
                    break;
                }

                if (this.token.type !== TokenType.Colon) {
                    hasErrors = true;
                    this.logError(this.token, `Unexpected token. Expecting \`:\` after member name`);
                    break;
                }

                this.expectAndParseTokenTo(objectMember.colonToken, TokenType.Colon);
                objectMember.name = variableOrLiteral;

                // Parse Value
                if (!this.isStartOfExpression()) {
                    hasErrors = true;
                    this.logError(this.token, "Expecting an expression for the value of the member");
                    break;
                }

                const expression = this.parseExpression(scriptObject);
                objectMember.value = expression;
                this.close(objectMember);

                scriptObject.members.add(objectMember);

                if (this.token.type === TokenType.Comma) {
                    if (this.isKeepTrivia) {
                        this.pushTokenToTrivia();
                        this.flushTriviasToLastTerminal();
                    }
                    this.nextToken();
                } else {
                    expectingEndOfInitializer = true;
                }

            } else {
                hasErrors = true;
                this.logError(this.token, "Unexpected token while parsing object initializer. Expecting identifier or string key.");
                break;
            }
        }

        this.allowNewLineLevel--;

        if (!hasErrors) {
            this.expectAndParseTokenTo(scriptObject.closeBrace, TokenType.CloseBrace);
        }

        return this.close(scriptObject);
    },

    parseInterpolatedString() {
        const expression = this.open(new ScriptInterpolatedStringExpression());

        if (this.token.type === TokenType.InterpolatedString) {
            expression.parts.add(this.parseInterpolatedStringPart());
        } else {
            // TokenType.BeginInterpolatedString
            expression.parts.add(this.parseInterpolatedStringPart());

            while (this.token.type !== TokenType.EndingInterpolatedString) {
                const nextExpression = this.parseExpression(expression);
                if (!nextExpression) {
                    break;
                }
                expression.parts.add(nextExpression);
            }

            if (this.token.type === TokenType.EndingInterpolatedString) {
                expression.parts.add(this.parseInterpolatedStringPart());
            }
        }

        return this.close(expression);
    },

    parseInterpolatedExpression() {
        const expression = this.open(new ScriptInterpolatedExpression());
        this.expectAndParseTokenTo(expression.openBrace, TokenType.OpenInterpolatedBrace);

        expression.expression = this.expectAndParseExpression(expression);

        if (this.token.type !== TokenType.CloseInterpolatedBrace) {
            this.logError(this.currentSpan, "Opened interpolated expression not closed");
        } else {
            this.expectAndParseTokenTo(expression.closeBrace, TokenType.CloseInterpolatedBrace);
        }

        return this.close(expression);
    },


    parseIncrementDecrementExpression() {
        const expression = this.open(new ScriptIncrementDecrementExpression());
        const unaryTokenType = this.token.type;

        // Parse Operator
        expression.operatorToken = this.parseToken(unaryTokenType);

        if (unaryTokenType === TokenType.DoublePlus) {
            expression.operator = ScriptUnaryOperator.Increment;
        } else {
            expression.operator = ScriptUnaryOperator.Decrement;
        }

        const newPrecedence = this.getDefaultUnaryOperatorPrecedence(expression.operator);

        // Parse Operand
        expression.right = this.expectAndParseExpression(expression, null, newPrecedence);

        // Validation: Operand must be a variable path
        // In C# checks `IScriptVariablePath`. In JS, check for Variable, Member, Indexer.
        // Simplified check:
        if (!expression.right) {
            // already logged
        }

        return this.close(expression);
    },

    parseUnaryExpression() {
        const unaryExpression = this.open(new ScriptUnaryExpression());
        const unaryTokenType = this.token.type;

        // Parse Operator
        unaryExpression.operatorToken = this.parseToken(unaryTokenType);

        switch (unaryTokenType) {
            case TokenType.Exclamation: unaryExpression.operator = ScriptUnaryOperator.Not; break;
            case TokenType.Minus: unaryExpression.operator = ScriptUnaryOperator.Negate; break;
            case TokenType.Plus: unaryExpression.operator = ScriptUnaryOperator.Plus; break;
            case TokenType.Arroba: unaryExpression.operator = ScriptUnaryOperator.FunctionAlias; break;
            case TokenType.Caret:
            case TokenType.DoubleCaret:
                if ((this.isScientific && unaryTokenType === TokenType.DoubleCaret) || (!this.isScientific && unaryTokenType === TokenType.Caret)) {
                    unaryExpression.operator = ScriptUnaryOperator.FunctionParametersExpand;
                }
                break;
            default:
                this.logError(`Unexpected token \`${unaryTokenType}\` for unary expression`);
                unaryExpression.operator = ScriptUnaryOperator.None;
                break;
        }

        const newPrecedence = this.getDefaultUnaryOperatorPrecedence(unaryExpression.operator);

        // Parse Operand
        unaryExpression.right = this.expectAndParseExpression(unaryExpression, null, newPrecedence);

        return this.close(unaryExpression);
    },

    // --- Helper Wrapper for Recursion ---
    expectAndParseExpression(parentNode, parentExpression = null, newPrecedence = 0, message = null, mode = 'Default') {
        if (this.isStartOfExpression()) {
            return this.parseExpression(parentNode, parentExpression, newPrecedence, mode);
        }
        this.logError(parentNode, message || `Expecting <expression> instead of \`${this.getAsTextForLog(this.token)}\``);
        return null;
    },

    isCurrentPipeOrExpressionContinuation() {
        return (this.isScientific && this.token.type === TokenType.PipeGreater) ||
            (!this.isScientific && this.token.type === TokenType.VerticalBar) ||
            this.token.type === TokenType.PipeGreater;
    },

    isPreviousCharWhitespace() {
        // Approximate check using previous token end vs current token start
        if (!this.previousToken) return false;
        return this.token.start.offset > this.previousToken.end.offset + 1;
    },

    isStringToken(type) {
        return type === TokenType.String || type === TokenType.InterpolatedString ||
            type === TokenType.BeginInterpolatedString || type === TokenType.ContinuationInterpolatedString ||
            type === TokenType.EndingInterpolatedString;
    },

    pushTokenToTrivia() {
        this.pushTrivia(this.token);
    }
};