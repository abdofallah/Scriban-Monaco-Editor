// syntax/expressions/ScriptAssignExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptAssignExpression extends ScriptExpression {
    constructor() {
        super();
        this._target = null;
        this._equalToken = new ScriptToken(TokenType.Equal, '=');
        this._value = null;
    }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get equalToken() { return this._equalToken; }
    set equalToken(value) { this._parentToThis('_equalToken', value); }

    get value() { return this._value; }
    set value(value) {
        this._parentToThis('_value', value);
        // Assignments don't output result in Scriban
        this.canOutput = false;
    }

    *children() {
        if (this._target) yield this._target;
        if (this._equalToken) yield this._equalToken;
        if (this._value) yield this._value;
    }
}