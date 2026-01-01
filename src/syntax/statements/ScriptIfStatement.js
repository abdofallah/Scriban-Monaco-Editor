// syntax/statements/ScriptIfStatement.js
import { ScriptConditionStatement } from './ScriptConditionStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptIfStatement extends ScriptConditionStatement {
    constructor() {
        super();
        this._ifKeyword = ScriptKeyword.if;
        this._condition = null;
        this._then = null;
        this._elseKeyword = null; // Only for 'else if'
        this._else = null; // Points to ScriptElseStatement or ScriptIfStatement (for else if)
    }

    get ifKeyword() { return this._ifKeyword; }
    set ifKeyword(value) { this._parentToThis('_ifKeyword', value); }

    get elseKeyword() { return this._elseKeyword; }
    set elseKeyword(value) { this._parentToThis('_elseKeyword', value); }

    get condition() { return this._condition; }
    set condition(value) { this._parentToThis('_condition', value); }

    get then() { return this._then; }
    set then(value) { this._parentToThis('_then', value); }

    get else() { return this._else; }
    set else(value) { this._parentToThis('_else', value); }

    get isElseIf() { return this._elseKeyword !== null; }

    *children() {
        if (this._elseKeyword) yield this._elseKeyword;
        if (this._ifKeyword) yield this._ifKeyword;
        if (this._condition) yield this._condition;
        if (this._then) yield this._then;
        if (this._else) yield this._else;
    }
}