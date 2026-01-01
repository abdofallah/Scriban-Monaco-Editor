/**
 * /syntax/ScriptStatement.js
 * 
 * Base class for all statement nodes (if, for, while, etc.).
 */
import { ScriptNode } from './ScriptNode.js';

export class ScriptStatement extends ScriptNode {
    constructor() {
        super();
        this.canOutput = true;
        this.canSkipEvaluation = false;
    }
}