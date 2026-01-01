import { ScribanFunctions, ScribanKeywords, Types } from './scriban-definitions.js';
import { Parser } from './parsing/Parser.js';
import { Lexer } from './parsing/Lexer.js';
import { TokenType } from './parsing/TokenType.js';

// Syntax Imports for Scope Analysis
import { ScriptForStatement } from './syntax/statements/ScriptForStatement.js';
import { ScriptTableRowStatement } from './syntax/statements/ScriptTableRowStatement.js';
import { ScriptBlockStatement } from './syntax/statements/ScriptBlockStatement.js';
import { ScriptExpressionStatement } from './syntax/statements/ScriptExpressionStatement.js';
import { ScriptAssignExpression } from './syntax/expressions/ScriptAssignExpression.js';
import { ScriptVariable, ScriptVariableScope } from './syntax/expressions/ScriptVariable.js';
import { ScriptFunction } from './syntax/statements/ScriptFunction.js';

export class ScribanCompletionProvider {
    constructor() {
        this.dynamicVariables = [];
        // We reuse the parser logic but instantiate per request to avoid stale state
    }

    /**
     * Updates the context variables (Global scope)
     * @param {Array} vars - List of variables { path, type, description }
     */
    setDynamicVariables(vars) {
        this.dynamicVariables = vars || [];
    }

    /**
     * Main Monaco hook
     */
    provideCompletionItems(model, position) {
        const fullText = model.getValue();
        const cursorOffset = model.getOffsetAt(position);

        // 1. Analyze Immediate Context (Backwards from cursor)
        const textUntilCursor = fullText.substring(0, cursorOffset);

        // Use new Lexer to get tokens up to cursor
        const lexer = new Lexer(textUntilCursor);
        const tokens = lexer.getAllTokens();

        // Remove the EOF token if present
        if (tokens.length > 0 && tokens[tokens.length - 1].type === TokenType.Eof) {
            tokens.pop();
        }

        const lastToken = tokens.length > 0 ? tokens[tokens.length - 1] : null;

        if (!lastToken) {
            return { suggestions: this.getScopedSuggestions(fullText, cursorOffset) };
        }

        // --- A. Pipe Context (|) ---
        if (lastToken.type === TokenType.VerticalBar || lastToken.type === TokenType.PipeGreater) {
            const lhsType = this.inferTypeBeforePipe(tokens, this.dynamicVariables, fullText);
            return { suggestions: this.getFunctionSuggestions(lhsType) };
        }

        // --- B. Member Access Context (.) ---
        if (lastToken.type === TokenType.Dot || lastToken.type === TokenType.QuestionDot) {
            const objectChain = this.extractObjectChain(tokens, fullText);
            if (objectChain) {
                return { suggestions: this.getMemberSuggestions(objectChain) };
            }
        }

        // --- C. Loop Keyword Context (in) ---
        if (lastToken.type === TokenType.Identifier) {
            const text = this.getTokenText(lastToken, fullText);
            if (text === 'in') {
                return { suggestions: this.getArraySuggestions() };
            }
        }

        // --- D. Default Scope Context ---
        return { suggestions: this.getScopedSuggestions(fullText, cursorOffset) };
    }

    /**
     * Helper to get text from a token using the full source string.
     */
    getTokenText(token, fullText) {
        if (!token) return "";
        if (token.start.offset >= fullText.length) return "";
        return fullText.substring(token.start.offset, token.end.offset + 1);
    }

    /**
     * Determines the return type of the expression left of the pipe.
     */
    inferTypeBeforePipe(tokens, contextVars, fullText) {
        if (tokens.length < 2) return Types.Any;
        const prevToken = tokens[tokens.length - 2];

        // 1. Literal Checks
        if (prevToken.type === TokenType.String) return Types.String;
        if (prevToken.type === TokenType.Integer || prevToken.type === TokenType.Float) return Types.Number;

        // 2. Variable Checks
        if (prevToken.type === TokenType.Identifier || prevToken.type === TokenType.IdentifierSpecial) {
            const chain = this.extractObjectChain(tokens.slice(0, -1), fullText);
            if (chain) {
                const variable = contextVars.find(v => v.path === chain);
                if (variable) return variable.type;
            }
        }
        return Types.Any;
    }

    extractObjectChain(tokens, fullText) {
        const parts = [];
        let i = tokens.length - 1;

        // If the list ends with a dot, skip it
        if (i >= 0 && (tokens[i].type === TokenType.Dot || tokens[i].type === TokenType.QuestionDot)) {
            i--;
        }

        while (i >= 0) {
            const t = tokens[i];

            if (t.type === TokenType.Identifier || t.type === TokenType.IdentifierSpecial) {
                const name = this.getTokenText(t, fullText);
                parts.unshift(name);
                i--;
                if (i >= 0) {
                    const prev = tokens[i];
                    if (prev.type === TokenType.Dot || prev.type === TokenType.QuestionDot) {
                        i--;
                        continue;
                    }
                }
                break;
            } else {
                break;
            }
        }
        return parts.join('.');
    }

    // --- Suggestion Generators ---

    getFunctionSuggestions(lhsType) {
        const suggestions = [];
        const isAny = lhsType === Types.Any;

        Object.keys(ScribanFunctions).forEach(key => {
            const def = ScribanFunctions[key];
            const firstArg = def.args[0];

            if (firstArg) {
                const compatible = isAny ||
                    (Array.isArray(firstArg.type)
                        ? firstArg.type.includes(lhsType)
                        : firstArg.type === lhsType) ||
                    firstArg.type === Types.Any;

                if (compatible) {
                    suggestions.push({
                        label: key,
                        kind: monaco.languages.CompletionItemKind.Function,
                        insertText: key,
                        detail: def.detail,
                        documentation: def.doc
                    });
                }
            }
        });
        return suggestions;
    }

    getMemberSuggestions(chain) {
        const suggestions = [];
        const prefix = chain + '.';

        // 1. Built-in Modules (e.g. date.now)
        const builtinMatches = Object.keys(ScribanFunctions).filter(k => k.startsWith(prefix));
        builtinMatches.forEach(k => {
            const funcName = k.replace(prefix, '');
            if (funcName.indexOf('.') === -1) {
                const def = ScribanFunctions[k];
                suggestions.push({
                    label: funcName,
                    kind: monaco.languages.CompletionItemKind.Method,
                    insertText: funcName,
                    detail: def.detail,
                    documentation: def.doc
                });
            }
        });

        // 2. Context Variables (e.g. customer.address -> city)
        this.dynamicVariables.forEach(v => {
            if (v.path.startsWith(prefix)) {
                const suffix = v.path.substring(prefix.length);
                const parts = suffix.split('.');
                const firstPart = parts[0];
                const isLeaf = parts.length === 1;

                if (!suggestions.some(s => s.label === firstPart)) {
                    suggestions.push({
                        label: firstPart,
                        kind: this.getIconForType(isLeaf ? v.type : Types.Object),
                        insertText: firstPart,
                        detail: isLeaf ? `(${v.type})` : '(object)',
                        documentation: v.description
                    });
                }
            }
        });

        return suggestions;
    }

    getArraySuggestions() {
        return this.dynamicVariables
            .filter(v => v.type === Types.Array)
            .map(v => ({
                label: v.path,
                kind: monaco.languages.CompletionItemKind.Variable,
                insertText: v.path,
                detail: 'Array'
            }));
    }

    // =========================================================================
    // The "Parser Trap" - Context Aware Suggestions
    // =========================================================================

    getScopedSuggestions(fullText, cursorOffset) {
        const suggestions = [];
        const addedLabels = new Set(); // Prevent duplicates

        // Helper to add unique suggestion
        const addSuggestion = (item) => {
            if (!addedLabels.has(item.label)) {
                suggestions.push(item);
                addedLabels.add(item.label);
            }
        };

        // 1. Add Global Variables & Keywords (Always available)
        this.getTopLevelSuggestions().forEach(addSuggestion);

        // 2. Run the Parser with the Cursor Trap
        const parser = new Parser(new Lexer(fullText));

        try {
            parser.run(cursorOffset);
        } catch (e) {
            if (e.isCursorTrap && e.blocks) {
                // e.blocks is the Stack of ScriptNode ASTs
                // Iterate Backwards: Innermost scope -> Outermost scope
                for (let i = e.blocks.length - 1; i >= 0; i--) {
                    const node = e.blocks[i];

                    // --- A. Loop Variables ($i in for/tablerow) ---
                    if (node instanceof ScriptForStatement || node instanceof ScriptTableRowStatement) {
                        if (node.variable instanceof ScriptVariable) {
                            // The loop variable (e.g. $item)
                            const varName = node.variable.name; // Includes $ if local
                            addSuggestion({
                                label: varName,
                                kind: monaco.languages.CompletionItemKind.Variable,
                                insertText: varName,
                                detail: `Loop Variable`,
                                sortText: '!' + varName // High priority
                            });
                        }

                        // The loop helper object ('for' or 'tablerow')
                        // These contain .index, .first, etc.
                        const helperName = node instanceof ScriptTableRowStatement ? 'tablerow' : 'for';
                        addSuggestion({
                            label: helperName,
                            kind: monaco.languages.CompletionItemKind.Class,
                            insertText: helperName,
                            detail: `Loop Helper object`,
                            sortText: '!!' + helperName // Very High priority
                        });
                    }

                    // --- B. Local Assignments inside Blocks ($var = ...) ---
                    if (node instanceof ScriptBlockStatement) {
                        // The 'statements' list contains nodes parsed *before* the cursor trap.
                        // We scan them for assignments to local variables.
                        for (const stmt of node.statements) {
                            if (stmt instanceof ScriptExpressionStatement &&
                                stmt.expression instanceof ScriptAssignExpression) {

                                const target = stmt.expression.target;
                                // We only care about Local variables (starting with $) being assigned
                                if (target instanceof ScriptVariable && target.scope === ScriptVariableScope.Local) {
                                    const varName = target.name;
                                    addSuggestion({
                                        label: varName,
                                        kind: monaco.languages.CompletionItemKind.Variable,
                                        insertText: varName,
                                        detail: `Local Variable`,
                                        sortText: '!' + varName
                                    });
                                }
                            }
                        }
                    }

                    // --- C. Function Parameters ---
                    if (node instanceof ScriptFunction) {
                        if (node.parameters) {
                            for (const param of node.parameters) {
                                if (param.name instanceof ScriptVariable) {
                                    const paramName = param.name.name;
                                    addSuggestion({
                                        label: paramName,
                                        kind: monaco.languages.CompletionItemKind.Property,
                                        insertText: paramName,
                                        detail: `Function Parameter`,
                                        sortText: '!' + paramName
                                    });
                                }
                            }
                        }
                    }
                }
            }
        }

        return suggestions;
    }

    getTopLevelSuggestions() {
        const suggestions = [];

        // Keywords
        ScribanKeywords.forEach(kw => {
            suggestions.push({
                label: kw,
                kind: monaco.languages.CompletionItemKind.Keyword,
                insertText: kw
            });
        });

        // Builtin Modules (date, math...)
        const roots = new Set(Object.keys(ScribanFunctions).map(k => k.split('.')[0]));
        roots.forEach(r => {
            suggestions.push({
                label: r,
                kind: monaco.languages.CompletionItemKind.Class,
                insertText: r
            });
        });

        // Context Variables
        const topLevelVars = new Set();
        this.dynamicVariables.forEach(v => {
            const root = v.path.split('.')[0];
            if (!topLevelVars.has(root)) {
                topLevelVars.add(root);
                suggestions.push({
                    label: root,
                    kind: this.getIconForType(v.type),
                    insertText: root,
                    detail: 'Context Variable'
                });
            }
        });

        return suggestions;
    }

    getIconForType(type) {
        switch (type) {
            case Types.String: return monaco.languages.CompletionItemKind.Text;
            case Types.Number: return monaco.languages.CompletionItemKind.Value;
            case Types.Boolean: return monaco.languages.CompletionItemKind.Constant;
            case Types.Array: return monaco.languages.CompletionItemKind.Enum;
            case Types.Object: return monaco.languages.CompletionItemKind.Module;
            default: return monaco.languages.CompletionItemKind.Variable;
        }
    }
}