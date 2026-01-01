// syntax/statements/ScriptForStatement.js
import { ScriptLoopStatementBase } from './ScriptLoopStatementBase.js';
import { ScriptKeyword } from '../ScriptKeyword.js';
import { ScriptList } from '../ScriptList.js';

export class ScriptForStatement extends ScriptLoopStatementBase {
    constructor() {
        super();
        this._forKeyword = ScriptKeyword.for;
        this._variable = null;
        this._inKeyword = ScriptKeyword.in;
        this._iterator = null;
        this._body = null;
        this._else = null; // For loops can have an 'else' block (if empty)

        // Parameters (reversed, limit, etc.) would ideally be stored here too
        // For simplicity in this port, we focus on the main structure
        this._namedArguments = new ScriptList();
        this._parentToThis('_namedArguments', this._namedArguments);
    }

    get forKeyword() { return this._forKeyword; }
    set forKeyword(value) { this._parentToThis('_forKeyword', value); }

    get variable() { return this._variable; }
    set variable(value) { this._parentToThis('_variable', value); }

    get inKeyword() { return this._inKeyword; }
    set inKeyword(value) { this._parentToThis('_inKeyword', value); }

    get iterator() { return this._iterator; }
    set iterator(value) { this._parentToThis('_iterator', value); }

    get namedArguments() { return this._namedArguments; }
    // No setter needed for ScriptList usually

    get body() { return this._body; }
    set body(value) { this._parentToThis('_body', value); }

    get else() { return this._else; }
    set else(value) { this._parentToThis('_else', value); }

    *children() {
        if (this._forKeyword) yield this._forKeyword;
        if (this._variable) yield this._variable;
        if (this._inKeyword) yield this._inKeyword;
        if (this._iterator) yield this._iterator;
        yield this._namedArguments;
        if (this._body) yield this._body;
        if (this._else) yield this._else;
    }
}