// syntax/statements/ScriptParameter.js
import { ScriptNode } from '../ScriptNode.js';

export class ScriptParameter extends ScriptNode {
    constructor() {
        super();
        this._name = null;                 // ScriptVariable
        this._equalOrTripleDotToken = null; // '=' (default val) or '...' (variadic)
        this._defaultValue = null;         // Expression
    }

    get name() { return this._name; }
    set name(value) { this._parentToThis('_name', value); }

    get equalOrTripleDotToken() { return this._equalOrTripleDotToken; }
    set equalOrTripleDotToken(value) { this._parentToThis('_equalOrTripleDotToken', value); }

    get defaultValue() { return this._defaultValue; }
    set defaultValue(value) { this._parentToThis('_defaultValue', value); }

    *children() {
        if (this._name) yield this._name;
        if (this._equalOrTripleDotToken) yield this._equalOrTripleDotToken;
        if (this._defaultValue) yield this._defaultValue;
    }
}