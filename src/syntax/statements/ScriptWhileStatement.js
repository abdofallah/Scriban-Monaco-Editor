// syntax/statements/ScriptWhileStatement.js
import { ScriptLoopStatementBase } from './ScriptLoopStatementBase.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptWhileStatement extends ScriptLoopStatementBase {
    constructor() {
        super();
        this._whileKeyword = ScriptKeyword.while;
        this._condition = null;
        this._body = null;
    }

    get whileKeyword() { return this._whileKeyword; }
    set whileKeyword(value) { this._parentToThis('_whileKeyword', value); }

    get condition() { return this._condition; }
    set condition(value) { this._parentToThis('_condition', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._whileKeyword) yield this._whileKeyword;
        if (this._condition) yield this._condition;
        if (this._body) yield this._body;
    }
}