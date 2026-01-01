// syntax/expressions/ScriptIsEmptyExpression.js
import { ScriptMemberExpression } from './ScriptMemberExpression.js';
import { ScriptToken } from '../ScriptToken.js';
import { TokenType } from '../../parsing/TokenType.js';

export class ScriptIsEmptyExpression extends ScriptMemberExpression {
    constructor() {
        super();
        this._questionToken = new ScriptToken(TokenType.Question, '?');
    }

    get questionToken() { return this._questionToken; }
    set questionToken(value) { this._parentToThis('_questionToken', value); }

    *children() {
        yield* super.children();
        if (this._questionToken) yield this._questionToken;
    }
}