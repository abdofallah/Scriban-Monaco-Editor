// syntax/statements/ScriptEscapeStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptWhitespaceMode } from '../ScriptWhitespaceMode.js';

export class ScriptEscapeStatement extends ScriptStatement {
    constructor() {
        super();
        this.whitespaceMode = ScriptWhitespaceMode.None;
        this.indent = null;
        this.isEntering = false; // true for {{, false for }}
        this.escapeCount = 0;
        this.canSkipEvaluation = true;
    }

    get isClosing() { return !this.isEntering; }
}