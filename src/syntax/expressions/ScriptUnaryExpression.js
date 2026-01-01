// syntax/expressions/ScriptUnaryExpression.js
import { ScriptExpression } from '../ScriptExpression.js';

export class ScriptUnaryExpression extends ScriptExpression {
    constructor() {
        super();
        this._operatorToken = null;
        this._right = null;
        this.operator = null; // ScriptUnaryOperator enum
    }

    get operatorToken() { return this._operatorToken; }
    set operatorToken(value) { this._parentToThis('_operatorToken', value); }

    get right() { return this._right; }
    set right(value) { this._parentToThis('_right', value); }

    *children() {
        if (this._operatorToken) yield this._operatorToken;
        if (this._right) yield this._right;
    }
}