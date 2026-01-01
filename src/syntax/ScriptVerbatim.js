/**
 * /syntax/ScriptVerbatim.js
 * 
 * Base class for nodes that represent a literal piece of text.
 * This class conceptually implements the C# IScriptTerminal interface by having a `trivias` property.
 */
import { ScriptNode } from './ScriptNode.js';

export class ScriptVerbatim extends ScriptNode {
    constructor(value = '') {
        super();
        this.value = value;

        // Corresponds to IScriptTerminal, holds comments/whitespace
        this.trivias = null;
    }
}