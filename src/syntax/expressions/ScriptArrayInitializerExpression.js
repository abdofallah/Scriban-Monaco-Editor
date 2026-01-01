// syntax/expressions/ScriptArrayInitializerExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptList } from '../ScriptList.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptArrayInitializerExpression extends ScriptExpression {
    constructor() {
        super();
        this._openBracketToken = new ScriptToken(TokenType.OpenBracket, '[');
        this._values = new ScriptList();
        this._closeBracketToken = new ScriptToken(TokenType.CloseBracket, ']');

        this._parentToThis('_values', this._values);
    }

    get openBracketToken() { return this._openBracketToken; }
    set openBracketToken(value) { this._parentToThis('_openBracketToken', value); }

    get values() { return this._values; }

    get closeBracketToken() { return this._closeBracketToken; }
    set closeBracketToken(value) { this._parentToThis('_closeBracketToken', value); }

    *children() {
        if (this._openBracketToken) yield this._openBracketToken;
        yield this._values;
        if (this._closeBracketToken) yield this._closeBracketToken;
    }
}