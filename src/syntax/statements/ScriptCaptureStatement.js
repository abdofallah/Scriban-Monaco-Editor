// syntax/statements/ScriptCaptureStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptCaptureStatement extends ScriptStatement {
    constructor() {
        super();
        this._captureKeyword = ScriptKeyword.capture;
        this._target = null; // ScriptExpression (Variable)
        this._body = null;   // ScriptBlockStatement
    }

    get captureKeyword() { return this._captureKeyword; }
    set captureKeyword(value) { this._parentToThis('_captureKeyword', value); }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._captureKeyword) yield this._captureKeyword;
        if (this._target) yield this._target;
        if (this._body) yield this._body;
    }
}