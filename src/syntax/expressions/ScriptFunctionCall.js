// syntax/expressions/ScriptFunctionCall.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptFunctionCall extends ScriptExpression {
    constructor() {
        super();
        this._target = null; // Function name or expression
        this._openParent = null; // '(' if explicit
        this._arguments = new ScriptList();
        this._closeParen = null; // ')' if explicit
        this._explicitCall = false; // true if f(x), false if f x

        this._parentToThis('_arguments', this._arguments);
    }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get openParent() { return this._openParent; }
    set openParent(value) { this._parentToThis('_openParent', value); }

    get arguments() { return this._arguments; }

    get closeParen() { return this._closeParen; }
    set closeParen(value) { this._parentToThis('_closeParen', value); }

    get explicitCall() { return this._explicitCall; }
    set explicitCall(value) { this._explicitCall = value; }

    *children() {
        if (this._target) yield this._target;
        if (this._openParent) yield this._openParent;
        yield this._arguments;
        if (this._closeParen) yield this._closeParen;
    }
}