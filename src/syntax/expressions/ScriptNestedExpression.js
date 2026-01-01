// syntax/expressions/ScriptNestedExpression.js
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptNestedExpression extends ScriptExpression {
    constructor() {
        super();
        this._openParen = new ScriptToken(TokenType.OpenParen, '(');
        this._expression = null;
        this._closeParen = new ScriptToken(TokenType.CloseParen, ')');
    }

    get openParen() { return this._openParen; }
    set openParen(value) { this._parentToThis('_openParen', value); }

    get expression() { return this._expression; }
    set expression(value) { this._parentToThis('_expression', value); }

    get closeParen() { return this._closeParen; }
    set closeParen(value) { this._parentToThis('_closeParen', value); }

    *children() {
        if (this._openParen) yield this._openParen;
        if (this._expression) yield this._expression;
        if (this._closeParen) yield this._closeParen;
    }
}