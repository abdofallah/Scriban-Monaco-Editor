// syntax/expressions/ScriptIncrementDecrementExpression.js
import { ScriptUnaryExpression } from './ScriptUnaryExpression.js';

export class ScriptIncrementDecrementExpression extends ScriptUnaryExpression {
    constructor() {
        super();
        this.post = false; // true for i++, false for ++i
    }

    // Inherits children() from ScriptUnaryExpression
}