// syntax/ScriptIdentifier.js
import { ScriptVerbatim } from './ScriptVerbatim.js';

export class ScriptIdentifier extends ScriptVerbatim {
    constructor(value = '') {
        super(value);
    }
}