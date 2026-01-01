// syntax/expressions/ScriptThisExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptThisExpression extends ScriptExpression {
    constructor() {
        super();
        this._thisKeyword = ScriptKeyword.this;
    }

    get thisKeyword() { return this._thisKeyword; }
    set thisKeyword(value) { this._parentToThis('_thisKeyword', value); }

    *children() {
        if (this._thisKeyword) yield this._thisKeyword;
    }
}