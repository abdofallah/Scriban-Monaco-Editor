// syntax/statements/ScriptBlockStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptBlockStatement extends ScriptStatement {
    constructor() {
        super();
        /** @type {ScriptList} */
        this._statements = new ScriptList();
        this._parentToThis('_statements', this._statements);
    }

    get statements() { return this._statements; }
    // No setter needed usually as ScriptList is mutable, but for consistency:
    set statements(value) { this._parentToThis('_statements', value); }

    *children() {
        yield this._statements;
    }
}