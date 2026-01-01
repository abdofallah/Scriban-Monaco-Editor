// syntax/statements/ScriptReadOnlyStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptReadOnlyStatement extends ScriptStatement {
    constructor() {
        super();
        this._readOnlyKeyword = ScriptKeyword.readonly;
        this._variable = null;
    }

    get readOnlyKeyword() { return this._readOnlyKeyword; }
    set readOnlyKeyword(value) { this._parentToThis('_readOnlyKeyword', value); }

    get variable() { return this._variable; }
    set variable(value) { this._parentToThis('_variable', value); }

    *children() {
        if (this._readOnlyKeyword) yield this._readOnlyKeyword;
        if (this._variable) yield this._variable;
    }
}