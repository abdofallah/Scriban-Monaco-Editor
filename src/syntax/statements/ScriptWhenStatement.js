// syntax/statements/ScriptWhenStatement.js
import { ScriptConditionStatement } from './ScriptConditionStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptWhenStatement extends ScriptConditionStatement {
    constructor() {
        super();
        this._whenKeyword = ScriptKeyword.when;
        this._values = new ScriptList(); // List of expressions (when 1, 2, 3)
        this._body = null; // The code to execute
        this._next = null; // The next 'when' or 'else'

        this._parentToThis('_values', this._values);
    }

    get whenKeyword() { return this._whenKeyword; }
    set whenKeyword(value) { this._parentToThis('_whenKeyword', value); }

    get values() { return this._values; }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    get next() { return this._next; }
    set next(value) { this._parentToThis('_next', value); }

    *children() {
        if (this._whenKeyword) yield this._whenKeyword;
        yield this._values;
        if (this._body) yield this._body;
        if (this._next) yield this._next;
    }
}