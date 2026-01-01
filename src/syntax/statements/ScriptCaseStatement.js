// syntax/statements/ScriptCaseStatement.js
import { ScriptConditionStatement } from './ScriptConditionStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptCaseStatement extends ScriptConditionStatement {
    constructor() {
        super();
        this._caseKeyword = ScriptKeyword.case;
        this._value = null; // Expression to match against
        this._body = null;  // Usually null, as 'when' follows immediately? 
        // Actually C# Parser puts the 'when' chain in the Body or Next?
        // Checking C#: It has a Body (ScriptBlockStatement) which usually contains empty or comments?
        // Wait, C# Parser logic: It parses `case <expr>` then expects `when`.
        // The `ScriptCaseStatement` links to the first `ScriptWhenStatement`? 
        // Ah, looking at C# ScriptCaseStatement: it inherits ScriptConditionStatement.
        // But usually `case` doesn't have a body logic like `if`. 
        // In Scriban C#, `case` acts as the header. The `when` are in the block?
        // No, `ScriptCaseStatement` has a `Body` which is a `ScriptBlockStatement`.
        // Inside that block, we find `ScriptWhenStatement`? 
        // Actually, looking at `ScriptWhenStatement`, it has a `Next` property.
        // Let's stick to the C# definition provided:
        // It has `Value` (expression) and `Body` (block).
    }

    get caseKeyword() { return this._caseKeyword; }
    set caseKeyword(value) { this._parentToThis('_caseKeyword', value); }

    get value() { return this._value; }
    set value(value) { this._parentToThis('_value', value); }

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    *children() {
        if (this._caseKeyword) yield this._caseKeyword;
        if (this._value) yield this._value;
        if (this._body) yield this._body;
    }
}