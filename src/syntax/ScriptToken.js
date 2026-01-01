/**
 * /syntax/ScriptToken.js
 * 
 * Represents a language token (e.g., an operator, a keyword). Inherits from ScriptVerbatim.
 */

import { ScriptVerbatim } from "./ScriptVerbatim.js";

export class ScriptToken extends ScriptVerbatim {
    constructor(type, value = '') {
        super(value);
        this.tokenType = type;
    }
}