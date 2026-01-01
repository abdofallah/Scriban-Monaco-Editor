// syntax/expressions/ScriptPipeCall.js
import { ScriptExpression } from '../ScriptExpression.js';

export class ScriptPipeCall extends ScriptExpression {
    constructor() {
        super();
        this._from = null;      // LHS
        this._pipeToken = null; // '|'
        this._to = null;        // RHS (FunctionCall)
    }

    get from() { return this._from; }
    set from(value) { this._parentToThis('_from', value); }

    get pipeToken() { return this._pipeToken; }
    set pipeToken(value) { this._parentToThis('_pipeToken', value); }

    get to() { return this._to; }
    set to(value) { this._parentToThis('_to', value); }

    *children() {
        if (this._from) yield this._from;
        if (this._pipeToken) yield this._pipeToken;
        if (this._to) yield this._to;
    }
}