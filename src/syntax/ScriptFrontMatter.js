// syntax/ScriptFrontMatter.js
import { ScriptStatement } from './ScriptStatement.js';
import { ScriptToken } from './ScriptToken.js';
import { TokenType } from '../parsing/TokenType.js';

export class ScriptFrontMatter extends ScriptStatement {
    constructor() {
        super();
        this._startMarker = new ScriptToken(TokenType.FrontMatterMarker, '+++');
        this._statements = null; // ScriptBlockStatement
        this._endMarker = new ScriptToken(TokenType.FrontMatterMarker, '+++');
    }

    get startMarker() { return this._startMarker; }
    set startMarker(value) { this._parentToThis('_startMarker', value); }

    get statements() { return this._statements; }
    set statements(value) { this._parentToThis('_statements', value); }

    get endMarker() { return this._endMarker; }
    set endMarker(value) { this._parentToThis('_endMarker', value); }

    *children() {
        if (this._startMarker) yield this._startMarker;
        if (this._statements) yield this._statements;
        if (this._endMarker) yield this._endMarker;
    }
}