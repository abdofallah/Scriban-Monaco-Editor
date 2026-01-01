// syntax/expressions/ScriptVariable.js
import { ScriptExpression } from '../ScriptExpression.js';

export const ScriptVariableScope = {
    Global: 'Global',
    Local: 'Local'
};

export class ScriptVariable extends ScriptExpression {
    constructor(name, scope) {
        super();
        this.baseName = name;
        this.scope = scope;

        switch (scope) {
            case ScriptVariableScope.Global:
                this.name = name;
                break;
            case ScriptVariableScope.Local:
                this.name = `$${name}`;
                break;
        }
    }

    /**
     * Factory method to create the specific variable type based on scope.
     * @param {string} name 
     * @param {string} scope - ScriptVariableScope
     */
    static create(name, scope) {
        switch (scope) {
            case ScriptVariableScope.Global:
                return new ScriptVariableGlobal(name);
            case ScriptVariableScope.Local:
                return new ScriptVariableLocal(name);
            default:
                throw new Error(`Scope \`${scope}\` is not supported`);
        }
    }

    static get global() { return ScriptVariableGlobal; }
    static get local() { return ScriptVariableLocal; }
}

export class ScriptVariableGlobal extends ScriptVariable {
    constructor(name) {
        super(name, ScriptVariableScope.Global);
    }
}

export class ScriptVariableLocal extends ScriptVariable {
    constructor(name) {
        super(name, ScriptVariableScope.Local);
    }
}