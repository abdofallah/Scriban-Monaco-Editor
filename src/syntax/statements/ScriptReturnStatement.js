// syntax/statements/ScriptReturnStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptReturnStatement extends ScriptStatement {
    constructor() {
        super();
        this._retKeyword = ScriptKeyword.ret;
        this._expression = null; // Optional return value
    }

    get retKeyword() { return this._retKeyword; }
    set retKeyword(value) { this._parentToThis('_retKeyword', value); }

    get expression() { return this._expression; }
    set expression(value) { this._parentToThis('_expression', value); }

    *children() {
        if (this._retKeyword) yield this._retKeyword;
        if (this._expression) yield this._expression;
    }
}