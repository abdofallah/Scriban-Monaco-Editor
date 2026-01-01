// syntax/expressions/ScriptConditionalExpression.js (Ternary)
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptConditionalExpression extends ScriptExpression {
    constructor() {
        super();
        this._condition = null;
        this._questionToken = new ScriptToken(TokenType.Question, '?');
        this._thenValue = null;
        this._colonToken = new ScriptToken(TokenType.Colon, ':');
        this._elseValue = null;
    }

    get condition() { return this._condition; }
    set condition(value) { this._parentToThis('_condition', value); }

    get questionToken() { return this._questionToken; }
    set questionToken(value) { this._parentToThis('_questionToken', value); }

    get thenValue() { return this._thenValue; }
    set thenValue(value) { this._parentToThis('_thenValue', value); }

    get colonToken() { return this._colonToken; }
    set colonToken(value) { this._parentToThis('_colonToken', value); }

    get elseValue() { return this._elseValue; }
    set elseValue(value) { this._parentToThis('_elseValue', value); }

    *children() {
        if (this._condition) yield this._condition;
        if (this._questionToken) yield this._questionToken;
        if (this._thenValue) yield this._thenValue;
        if (this._colonToken) yield this._colonToken;
        if (this._elseValue) yield this._elseValue;
    }
}