/**
 * /syntax/ScriptExpression.js
 * 
 * Base class for all expression nodes (literals, binary ops, function calls, etc.).
 */

import { ScriptNode } from './ScriptNode.js';

export class ScriptExpression extends ScriptNode {
    constructor() {
        super();
        // All expressions are statements that can output their result.
        this.canOutput = true;
    }
}