// syntax/statements/ScriptElseStatement.js
import { ScriptConditionStatement } from './ScriptConditionStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptElseStatement extends ScriptConditionStatement {
    constructor() {
        super();
        this._elseKeyword = ScriptKeyword.else;
        this._body = null;
    }

    get elseKeyword() { return this._elseKeyword; }
    set elseKeyword(value) { this._parentToThis('_elseKeyword', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._elseKeyword) yield this._elseKeyword;
        if (this._body) yield this._body;
    }
}