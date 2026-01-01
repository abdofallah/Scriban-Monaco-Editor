// syntax/expressions/ScriptBinaryExpression.js
import { ScriptExpression } from '../ScriptExpression.js';

export class ScriptBinaryExpression extends ScriptExpression {
    constructor() {
        super();
        this._left = null;
        this._operatorToken = null; // ScriptToken
        this._right = null;
        this.operator = null; // ScriptBinaryOperator enum value (string or symbol)
    }

    get left() { return this._left; }
    set left(value) { this._parentToThis('_left', value); }

    get operatorToken() { return this._operatorToken; }
    set operatorToken(value) { this._parentToThis('_operatorToken', value); }

    get right() { return this._right; }
    set right(value) { this._parentToThis('_right', value); }

    *children() {
        if (this._left) yield this._left;
        if (this._operatorToken) yield this._operatorToken;
        if (this._right) yield this._right;
    }
}