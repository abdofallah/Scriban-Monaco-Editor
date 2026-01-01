// syntax/expressions/ScriptAnonymousFunction.js
import { ScriptExpression } from '../ScriptExpression.js';

export class ScriptAnonymousFunction extends ScriptExpression {
    constructor() {
        super();
        this._function = null; // ScriptFunction
    }

    get function() { return this._function; }
    set function(value) { this._parentToThis('_function', value); }

    *children() {
        if (this._function) yield this._function;
    }
}