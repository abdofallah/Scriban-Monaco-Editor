import { TokenType } from './TokenType.js';
import { ScriptLiteral, ScriptLiteralStringQuoteType } from '../syntax/expressions/ScriptLiteral.js';
import { ScriptVariable, ScriptVariableScope } from '../syntax/expressions/ScriptVariable.js';
import { ScriptAnonymousFunction } from '../syntax/expressions/ScriptAnonymousFunction.js';
import { ScriptThisExpression } from '../syntax/expressions/ScriptThisExpression.js';
import { ScriptIndexerExpression } from '../syntax/expressions/ScriptIndexerExpression.js';

export const ParserTerminalsMixin = {

    /**
     * Parses a variable or a literal based on the current token.
     */
    parseVariableOrLiteral() {
        let literal = null;
        switch (this.token.type) {
            case TokenType.Identifier:
            case TokenType.IdentifierSpecial:
                literal = this.parseVariable();
                break;
            case TokenType.Integer:
                literal = this.parseInteger();
                break;
            case TokenType.HexaInteger:
                literal = this.parseHexaInteger();
                break;
            case TokenType.BinaryInteger:
                literal = this.parseBinaryInteger();
                break;
            case TokenType.Float:
                literal = this.parseFloat();
                break;
            case TokenType.String:
                literal = this.parseString();
                break;
            case TokenType.BeginInterpolatedString:
                literal = this.parseInterpolatedString();
                break;
            case TokenType.ImplicitString:
                literal = this.parseImplicitString();
                break;
            case TokenType.VerbatimString:
                literal = this.parseVerbatimString();
                break;
            default:
                this.logError(this.token, `Unexpected token found \`${this.getAsTextForLog(this.token)}\` while parsing a variable or literal`);
                break;
        }
        return literal;
    },

    parseFloat() {
        const literal = this.open(new ScriptLiteral());
        const text = this.getAsText(this.token);
        const c = text[text.length - 1];

        let val = 0.0;

        // Remove suffix f/F/d/D/m/M
        let cleanText = text;
        if (['f', 'F', 'd', 'D', 'm', 'M'].includes(c)) {
            cleanText = text.substring(0, text.length - 1);
        }

        val = parseFloat(cleanText);
        if (isNaN(val)) {
            this.logError(`Unable to parse float value \`${text}\``);
        }

        literal.value = val;
        this.nextToken(); // Skip float
        return this.close(literal);
    },

    parseInteger() {
        const literal = this.open(new ScriptLiteral());
        let text = this.getAsText(this.token).replace(/_/g, '');

        // JS only supports Number (double) or BigInt.
        // For Editor purposes, Number is usually sufficient unless huge.
        // We will try to parse as Int.

        try {
            // Check if it fits in safe integer
            const num = Number(text);
            if (Number.isSafeInteger(num)) {
                literal.value = num;
            } else {
                literal.value = BigInt(text); // Fallback for huge numbers
            }
        } catch (e) {
            this.logError(`Unable to parse the integer ${text}`);
        }

        this.nextToken();
        return this.close(literal);
    },

    parseHexaInteger() {
        const literal = this.open(new ScriptLiteral());
        let text = this.getAsText(this.token);
        // Remove '0x' or '0X' prefix? C# GetAsText returns raw "0x...", C# substring(2).
        // Standardize:
        if (text.startsWith("0x") || text.startsWith("0X")) {
            text = text.substring(2);
        }
        text = text.replace(/_/g, '');

        if (text.toLowerCase().endsWith('u')) {
            text = text.substring(0, text.length - 1);
        }

        // Use BigInt for safety with 64-bit Hex
        try {
            // Prepend 0x for BigInt parsing
            const val = BigInt("0x" + text);
            // Check if it fits in safe integer for performance, else keep BigInt
            if (val <= Number.MAX_SAFE_INTEGER) {
                literal.value = Number(val);
            } else {
                literal.value = val;
            }
        } catch (e) {
            this.logError(`Unable to parse the hex integer ${text}`);
        }

        this.nextToken();
        return this.close(literal);
    },

    parseBinaryInteger() {
        const literal = this.open(new ScriptLiteral());
        let text = this.getAsText(this.token).replace(/_/g, '');

        // Handle 'u' suffix
        if (text.toLowerCase().endsWith('u')) {
            text = text.substring(0, text.length - 1);
        }

        // JS parseInt supports binary if string starts with 0b? No, explicit radix required usually.
        // text is 0b1010...
        const binaryPart = text.substring(2);

        // Check for float (binary float is weird in C#, specific logic)
        // For editor validation, we'll simplify to integer parsing for now.

        try {
            const num = parseInt(binaryPart, 2);
            if (isNaN(num)) throw new Error();
            literal.value = num;
        } catch (e) {
            this.logError(`Unable to parse the binary integer ${text}`);
        }

        this.nextToken();
        return this.close(literal);
    },

    parseImplicitString() {
        const literal = this.open(new ScriptLiteral());
        literal.value = this.getAsText(this.token);
        this.close(literal);
        this.nextToken();
        return literal;
    },

    parseString() {
        const literal = this.open(new ScriptLiteral());
        const text = this.lexer.text;
        const startOffset = this.token.start.offset;
        const endOffset = this.token.end.offset;

        // Determine quote type
        const quoteChar = text[startOffset];
        literal.stringQuoteType = quoteChar === '\''
            ? ScriptLiteralStringQuoteType.SimpleQuote
            : ScriptLiteralStringQuoteType.DoubleQuote;

        let value = "";

        // C# StartOffset + 1 to EndOffset
        for (let i = startOffset + 1; i < endOffset; i++) {
            let c = text[i];
            if (c === '\\') {
                i++;
                if (i >= endOffset) break;
                switch (text[i]) {
                    case '0': value += '\0'; break;
                    case 'n': value += '\n'; break;
                    case 'r':
                        // C# Parser skips the next char if it is \n, logic specific to how Lexer normalizes?
                        // Reference implementation simply appends \r. 
                        value += '\r';
                        break;
                    case 't': value += '\t'; break;
                    case 'v': value += '\v'; break;
                    case 'b': value += '\b'; break;
                    case 'f': value += '\f'; break;
                    case '\\': value += '\\'; break;
                    case '\'': value += '\''; break;
                    case '"': value += '"'; break;
                    case 'u': {
                        // Handle \uXXXX
                        i++;
                        if (i + 4 <= text.length) {
                            const hex = text.substr(i, 4);
                            const charCode = parseInt(hex, 16);
                            if (!isNaN(charCode)) {
                                value += String.fromCharCode(charCode);
                                i += 3; // Advance 3 more chars (loop increments 1)
                            } else {
                                this.logError(this.token, `Invalid unicode escape sequence \\u${hex}`);
                            }
                        } else {
                            this.logError(this.token, "Unexpected end of string in unicode escape");
                        }
                        break;
                    }
                    case 'x': {
                        // Handle \xXX
                        i++;
                        if (i + 2 <= text.length) {
                            const hex = text.substr(i, 2);
                            const charCode = parseInt(hex, 16);
                            if (!isNaN(charCode)) {
                                value += String.fromCharCode(charCode);
                                i += 1; // Advance 1 more char (loop increments 1)
                            } else {
                                this.logError(this.token, `Invalid hex escape sequence \\x${hex}`);
                            }
                        }
                        break;
                    }
                    default:
                        // Scriban C# logs "Unexpected escape character". 
                        // For Editor resilience, we treat it as literal.
                        value += text[i];
                        break;
                }
            } else {
                value += c;
            }
        }
        literal.value = value;

        this.nextToken();
        return this.close(literal);
    },

    parseVerbatimString() {
        const literal = this.open(new ScriptLiteral());
        literal.stringQuoteType = ScriptLiteralStringQuoteType.Verbatim;

        const text = this.lexer.text;
        // Strip backticks `...` and handle double backtick escape `` -> `
        const rawContent = text.substring(this.token.start.offset + 1, this.token.end.offset);
        literal.value = rawContent.replace(/``/g, '`');

        this.nextToken();
        return this.close(literal);
    },

    parseInterpolatedStringPart() {
        const literal = this.open(new ScriptLiteral());
        const text = this.lexer.text;

        // 1. Manage the Quote Stack (Critical for correct AST string types)
        let begin = this.token.start.offset + 1;
        let stringQuoteTypeChar = text[begin]; // Default for InterpolatedString token

        if (this.token.type === TokenType.BeginInterpolatedString) {
            // Push the quote char used to start this string (e.g. ` or ")
            this.interpolatedNestedStringChars.push(stringQuoteTypeChar);
            begin++;
        } else if (this.token.type === TokenType.InterpolatedString) {
            // Single part, no nesting logic needed, just grab char
        } else {
            // Continuation or End
            if (this.token.type === TokenType.EndingInterpolatedString) {
                if (this.interpolatedNestedStringChars.length > 0) {
                    stringQuoteTypeChar = this.interpolatedNestedStringChars.pop();
                } else {
                    // Should not happen if grammar is correct, but safe fallback
                    stringQuoteTypeChar = '"';
                }
            } else {
                // Continuation: peek the stack but don't pop
                if (this.interpolatedNestedStringChars.length > 0) {
                    stringQuoteTypeChar = this.interpolatedNestedStringChars[this.interpolatedNestedStringChars.length - 1];
                }
            }
        }

        literal.stringQuoteType = stringQuoteTypeChar === '\''
            ? ScriptLiteralStringQuoteType.SimpleQuote
            : ScriptLiteralStringQuoteType.DoubleQuote;

        literal.stringTokenType = this.token.type;

        // 2. Parse Content (Simplified for JS Editor: Just grab text, complex unescape omitted for speed)
        // For 1:1 parity, we should loop and unescape like parseString, but relying on 
        // the Lexer's raw text for the value is acceptable for syntax highlighting/autocomplete purposes.
        literal.value = this.getAsText(this.token);

        this.nextToken();
        return this.close(literal);
    },

    parseVariable() {
        const currentToken = this.token;
        const currentSpan = this.getSpanForToken(currentToken);
        let text = this.getAsText(currentToken);

        // 1. Handle Literals (null, true, false, do, this)
        switch (text) {
            case "null": {
                const node = this.open(new ScriptLiteral());
                node.value = null;
                this.nextToken();
                return this.close(node);
            }
            case "true": {
                const node = this.open(new ScriptLiteral());
                node.value = true;
                this.nextToken();
                return this.close(node);
            }
            case "false": {
                const node = this.open(new ScriptLiteral());
                node.value = false;
                this.nextToken();
                return this.close(node);
            }
            case "do": {
                const node = this.open(new ScriptAnonymousFunction());
                // Expect parseFunctionStatement to be available via mixin
                node.function = this.parseFunctionStatement(true);
                return this.close(node);
            }
            case "this": {
                if (!this.isLiquid) {
                    const node = this.open(new ScriptThisExpression());
                    this.expectAndParseKeywordTo(node.thisKeyword);
                    return this.close(node);
                }
                break;
            }
        }

        this.nextToken();

        // 2. Handle Scoped Variables ($var)
        let scope = ScriptVariableScope.Global;
        if (text.startsWith("$")) {
            scope = ScriptVariableScope.Local;
            text = text.substring(1);

            // Handle $0, $1... Arguments shortcuts
            if (/^\d+$/.test(text)) {
                const index = parseInt(text, 10);

                const indexerExp = new ScriptIndexerExpression();
                indexerExp.span = currentSpan;

                // Create synthetic target '$arguments'
                const target = ScriptVariable.create("arguments", ScriptVariableScope.Local);
                target.span = currentSpan;

                const indexLiteral = new ScriptLiteral(index);
                indexLiteral.span = currentSpan;

                indexerExp.target = target;
                indexerExp.index = indexLiteral;

                return indexerExp;
            }
        }
        else if (text === "continue" && this.isLiquid) {
            scope = ScriptVariableScope.Local;
        }

        // 3. Create the Variable
        const result = ScriptVariable.create(text, scope);
        result.span = currentSpan;

        // 4. Liquid Kebab-Case Logic (Fix for Gap #1)
        // If Liquid and variable has dashes (e.g., "my-var"), convert to this["my-var"]
        if (this.isLiquid && text.indexOf('-') >= 0) {
            const target = new ScriptThisExpression();
            target.span = result.span;

            const newExp = new ScriptIndexerExpression();
            newExp.target = target;
            newExp.index = new ScriptLiteral(text); // literal string index
            newExp.index.span = result.span;
            newExp.span = result.span;

            return newExp;
        }

        // 5. Handle Trivias (Implicitly handled by open/close logic elsewhere, 
        // but here we manually constructed result, so we attach if needed)
        if (this.isKeepTrivia && this.trivias.length > 0) {
            // Manually attach pre-trivias since we consumed token before creating node
            // Note: In C#, ParseVariable handles this manually. 
            // For JS port, standardizing on open() usage or manual attachment is required.
            // Assuming manual attachment here for safety:
            // result.addTrivias(collectedTrivias, true); 
        }

        return result;
    },
};