// syntax/statements/ScriptWithStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptWithStatement extends ScriptStatement {
    constructor() {
        super();
        this._withKeyword = ScriptKeyword.with;
        this._name = null; // Variable
        this._body = null; // Block
    }

    get withKeyword() { return this._withKeyword; }
    set withKeyword(value) { this._parentToThis('_withKeyword', value); }

    get name() { return this._name; }
    set name(value) { this._parentToThis('_name', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._withKeyword) yield this._withKeyword;
        if (this._name) yield this._name;
        if (this._body) yield this._body;
    }
}