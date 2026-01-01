// syntax/expressions/ScriptMemberExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptMemberExpression extends ScriptExpression {
    constructor() {
        super();
        this._target = null;
        this._dotToken = new ScriptToken(TokenType.Dot, '.');
        this._member = null; // ScriptVariable
    }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get dotToken() { return this._dotToken; }
    set dotToken(value) { this._parentToThis('_dotToken', value); }

    get member() { return this._member; }
    set member(value) { this._parentToThis('_member', value); }

    *children() {
        if (this._target) yield this._target;
        if (this._dotToken) yield this._dotToken;
        if (this._member) yield this._member;
    }
}