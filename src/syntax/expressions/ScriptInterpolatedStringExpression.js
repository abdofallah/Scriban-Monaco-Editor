// syntax/expressions/ScriptInterpolatedStringExpression.js ( $"..." )
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptInterpolatedStringExpression extends ScriptExpression {
    constructor() {
        super();
        this._parts = new ScriptList();
        this._parentToThis('_parts', this._parts);
    }

    get parts() { return this._parts; }

    *children() {
        yield this._parts;
    }
}