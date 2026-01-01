// syntax/statements/ScriptImportStatement.js
import { ScriptStatement } from '../ScriptStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptImportStatement extends ScriptStatement {
    constructor() {
        super();
        this._importKeyword = ScriptKeyword.import;
        this._expression = null;
    }

    get importKeyword() { return this._importKeyword; }
    set importKeyword(value) { this._parentToThis('_importKeyword', value); }

    get expression() { return this._expression; }
    set expression(value) { this._parentToThis('_expression', value); }

    *children() {
        if (this._importKeyword) yield this._importKeyword;
        if (this._expression) yield this._expression;
    }
}