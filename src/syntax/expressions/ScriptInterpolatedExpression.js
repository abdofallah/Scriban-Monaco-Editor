// syntax/expressions/ScriptInterpolatedExpression.js ( { expr } inside string )
import { ScriptExpression } from '../ScriptExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptInterpolatedExpression extends ScriptExpression {
    constructor() {
        super();
        this._openBrace = new ScriptToken(TokenType.OpenInterpolatedBrace, '{');
        this._expression = null;
        this._closeBrace = new ScriptToken(TokenType.CloseInterpolatedBrace, '}');
    }

    get openBrace() { return this._openBrace; }
    set openBrace(value) { this._parentToThis('_openBrace', value); }

    get expression() { return this._expression; }
    set expression(value) { this._parentToThis('_expression', value); }

    get closeBrace() { return this._closeBrace; }
    set closeBrace(value) { this._parentToThis('_closeBrace', value); }

    *children() {
        if (this._openBrace) yield this._openBrace;
        if (this._expression) yield this._expression;
        if (this._closeBrace) yield this._closeBrace;
    }
}