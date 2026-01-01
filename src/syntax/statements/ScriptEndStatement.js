// syntax/statements/ScriptEndStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptEndStatement extends ScriptStatement {
    constructor() {
        super();
        this._endKeyword = ScriptKeyword.end;
        this.canSkipEvaluation = true;
    }

    get endKeyword() { return this._endKeyword; }
    set endKeyword(value) { this._parentToThis('_endKeyword', value); }

    *children() {
        if (this._endKeyword) yield this._endKeyword;
    }
}