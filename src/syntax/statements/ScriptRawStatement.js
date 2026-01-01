// syntax/statements/ScriptRawStatement.js
import { ScriptStatement } from '../ScriptStatement.js';

export class ScriptRawStatement extends ScriptStatement {
    constructor() {
        super();
        this._text = null;
        this.isEscape = false; // Distinguishes raw text vs escaped block content
    }

    get text() { return this._text; }
    set text(value) { this._text = value; }
}