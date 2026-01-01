// syntax/statements/ScriptWrapStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptWrapStatement extends ScriptStatement {
    constructor() {
        super();
        this._wrapKeyword = ScriptKeyword.wrap;
        this._target = null;
        this._body = null;
    }

    get wrapKeyword() { return this._wrapKeyword; }
    set wrapKeyword(value) { this._parentToThis('_wrapKeyword', value); }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._wrapKeyword) yield this._wrapKeyword;
        if (this._target) yield this._target;
        if (this._body) yield this._body;
    }
}