// syntax/expressions/ScriptNamedArgument.js
import { ScriptExpression } from '../ScriptExpression.js';

export class ScriptNamedArgument extends ScriptExpression {
    constructor() {
        super();
        this._name = null;       // ScriptVariable
        this._colonToken = null; // ':'
        this._value = null;      // ScriptExpression
    }

    get name() { return this._name; }
    set name(value) { this._parentToThis('_name', value); }

    get colonToken() { return this._colonToken; }
    set colonToken(value) { this._parentToThis('_colonToken', value); }

    get value() { return this._value; }
    set value(value) { this._parentToThis('_value', value); }

    *children() {
        if (this._name) yield this._name;
        if (this._colonToken) yield this._colonToken;
        if (this._value) yield this._value;
    }
}