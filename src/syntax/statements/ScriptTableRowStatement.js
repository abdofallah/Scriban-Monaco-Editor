// syntax/statements/ScriptTableRowStatement.js
import { ScriptForStatement } from './ScriptForStatement.js';
import { ScriptKeyword } from '../ScriptKeyword.js';

export class ScriptTableRowStatement extends ScriptForStatement {
    constructor() {
        super();
        // In C# constructor: ForOrTableRowKeyword = ScriptKeyword.TableRow()
        // We override the default 'for' keyword here
        this.forKeyword = new ScriptKeyword('tablerow');
        this._columnsCount = 1;
    }
}