// syntax/expressions/ScriptObjectInitializerExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptNode } from '../ScriptNode.js';
import { ScriptList } from '../ScriptList.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptObjectMember extends ScriptNode {
    constructor() {
        super();
        this._name = null;       // ScriptExpression (Literal or Variable)
        this._colonToken = new ScriptToken(TokenType.Colon, ':');
        this._value = null;      // ScriptExpression
    }

    get name() { return this._name; }
    set name(value) { this._parentToThis('_name', value); }

    get colonToken() { return this._colonToken; }
    set colonToken(value) { this._parentToThis('_colonToken', value); }

    get value() { return this._value; }
    set value(value) { this._parentToThis('_value', value); }

    *children() {
        if (this._name) yield this._name;
        if (this._colonToken) yield this._colonToken;
        if (this._value) yield this._value;
    }
}

export class ScriptObjectInitializerExpression extends ScriptExpression {
    constructor() {
        super();
        this._openBrace = new ScriptToken(TokenType.OpenBrace, '{');
        this._members = new ScriptList();
        this._closeBrace = new ScriptToken(TokenType.CloseBrace, '}');

        this._parentToThis('_members', this._members);
    }

    get openBrace() { return this._openBrace; }
    set openBrace(value) { this._parentToThis('_openBrace', value); }

    get members() { return this._members; }

    get closeBrace() { return this._closeBrace; }
    set closeBrace(value) { this._parentToThis('_closeBrace', value); }

    *children() {
        if (this._openBrace) yield this._openBrace;
        yield this._members;
        if (this._closeBrace) yield this._closeBrace;
    }
}