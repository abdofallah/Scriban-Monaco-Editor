// syntax/statements/ScriptBreakStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptBreakStatement extends ScriptStatement {
    constructor() {
        super();
        this._breakKeyword = ScriptKeyword.break;
    }
    get breakKeyword() { return this._breakKeyword; }
    set breakKeyword(value) { this._parentToThis('_breakKeyword', value); }

    *children() { if (this._breakKeyword) yield this._breakKeyword; }
}
