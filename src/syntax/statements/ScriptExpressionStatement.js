// syntax/statements/ScriptExpressionStatement.js
import { ScriptStatement } from '../ScriptStatement.js';

export class ScriptExpressionStatement extends ScriptStatement {
    constructor() {
        super();
        this._expression = null;
    }

    get expression() { return this._expression; }
    set expression(value) {
        this._parentToThis('_expression', value);
        // If it's an assignment (a = 1), it doesn't output anything.
        // We will detect this type during parsing/validation.
    }

    *children() {
        if (this._expression) yield this._expression;
    }
}