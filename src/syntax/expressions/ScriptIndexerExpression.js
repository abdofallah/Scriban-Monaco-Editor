// syntax/expressions/ScriptIndexerExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptIndexerExpression extends ScriptExpression {
    constructor() {
        super();
        this._target = null;
        this._openBracket = new ScriptToken(TokenType.OpenBracket, '[');
        this._index = null;
        this._closeBracket = new ScriptToken(TokenType.CloseBracket, ']');
    }

    get target() { return this._target; }
    set target(value) { this._parentToThis('_target', value); }

    get openBracket() { return this._openBracket; }
    set openBracket(value) { this._parentToThis('_openBracket', value); }

    get index() { return this._index; }
    set index(value) { this._parentToThis('_index', value); }

    get closeBracket() { return this._closeBracket; }
    set closeBracket(value) { this._parentToThis('_closeBracket', value); }

    *children() {
        if (this._target) yield this._target;
        if (this._openBracket) yield this._openBracket;
        if (this._index) yield this._index;
        if (this._closeBracket) yield this._closeBracket;
    }
}