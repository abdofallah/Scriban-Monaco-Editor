// syntax/statements/ScriptContinueStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptContinueStatement extends ScriptStatement {
    constructor() {
        super();
        this._continueKeyword = ScriptKeyword.continue;
    }
    get continueKeyword() { return this._continueKeyword; }
    set continueKeyword(value) { this._parentToThis('_continueKeyword', value); }

    *children() { if (this._continueKeyword) yield this._continueKeyword; }
}