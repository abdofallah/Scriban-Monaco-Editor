// syntax/ScriptKeyword.js
import { ScriptVerbatim } from './ScriptVerbatim.js';

export class ScriptKeyword extends ScriptVerbatim {
    constructor(value = '') {
        super(value);
    }

    static get if() { return new ScriptKeyword('if'); }
    static get else() { return new ScriptKeyword('else'); }
    static get end() { return new ScriptKeyword('end'); }
    static get for() { return new ScriptKeyword('for'); }
    static get in() { return new ScriptKeyword('in'); }
    static get while() { return new ScriptKeyword('while'); }
    static get break() { return new ScriptKeyword('break'); }
    static get continue() { return new ScriptKeyword('continue'); }
    static get case() { return new ScriptKeyword('case'); }
    static get when() { return new ScriptKeyword('when'); }
    static get func() { return new ScriptKeyword('func'); }
    static get ret() { return new ScriptKeyword('ret'); }
    static get capture() { return new ScriptKeyword('capture'); }
    static get readonly() { return new ScriptKeyword('readonly'); }
    static get import() { return new ScriptKeyword('import'); }
    static get with() { return new ScriptKeyword('with'); }
    static get wrap() { return new ScriptKeyword('wrap'); }
}