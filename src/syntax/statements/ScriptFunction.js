// syntax/statements/ScriptFunction.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptFunction extends ScriptStatement {
    constructor() {
        super();
        this._funcToken = null;      // 'func' keyword
        this._nameOrDoToken = null;  // Variable (name) or 'do' keyword
        this._openParen = null;      // '('
        this._parameters = null;     // List of parameters
        this._closeParen = null;     // ')'
        this._equalToken = null;     // '=' (for inline functions)
        this._body = null;           // BlockStatement or ExpressionStatement
    }

    get funcToken() { return this._funcToken; }
    set funcToken(value) { this._parentToThis('_funcToken', value); }

    get nameOrDoToken() { return this._nameOrDoToken; }
    set nameOrDoToken(value) { this._parentToThis('_nameOrDoToken', value); }

    get openParen() { return this._openParen; }
    set openParen(value) { this._parentToThis('_openParen', value); }

    get parameters() { return this._parameters; }
    set parameters(value) { this._parentToThis('_parameters', value); }

    get closeParen() { return this._closeParen; }
    set closeParen(value) { this._parentToThis('_closeParen', value); }

    get equalToken() { return this._equalToken; }
    set equalToken(value) { this._parentToThis('_equalToken', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    get isAnonymous() {
        // In C#, it checks if NameOrDoToken is a ScriptVariable. 
        // For JS, we check if it is NOT a variable or is the 'do' keyword.
        return this._nameOrDoToken && this._nameOrDoToken.value === 'do';
    }

    *children() {
        if (this._funcToken) yield this._funcToken;
        if (this._nameOrDoToken) yield this._nameOrDoToken;
        if (this._openParen) yield this._openParen;
        if (this._parameters) yield this._parameters;
        if (this._closeParen) yield this._closeParen;
        if (this._equalToken) yield this._equalToken;
        if (this._body) yield this._body;
    }
}