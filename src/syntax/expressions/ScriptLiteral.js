// syntax/expressions/ScriptLiteral.js
import { ScriptExpression } from '../ScriptExpression.js';
import { TokenType } from '../../parsing/TokenType.js';

export const ScriptLiteralStringQuoteType = {
    DoubleQuote: 'DoubleQuote',
    SimpleQuote: 'SimpleQuote',
    Verbatim: 'Verbatim'
};

export class ScriptLiteral extends ScriptExpression {
    constructor(value) {
        super();
        this.value = value;
        this.stringQuoteType = ScriptLiteralStringQuoteType.DoubleQuote;
        this.stringTokenType = TokenType.String;
    }

    isPositiveInteger() {
        if (typeof this.value === 'number') {
            return Number.isInteger(this.value) && this.value >= 0;
        }
        return false;
    }
}