import { Lexer } from './parsing/Lexer.js';
import { Parser } from './parsing/Parser.js';

export class ScribanValidator {
    constructor() {
        // No persistent state needed
    }

    /**
     * Validates the content of the editor model using the new Recursive Descent Parser.
     * @param {monaco.editor.ITextModel} model - The Monaco model
     * @param {Array} contextVariables - Dynamic variables (Not strictly used for syntax checking, but available for future semantic checks)
     */
    validate(model, contextVariables = []) {
        const code = model.getValue();
        const markers = [];

        try {
            // 1. Initialize the Engine
            // We create a fresh Lexer and Parser for every validation run to ensure no stale state.
            const lexer = new Lexer(code);
            const parser = new Parser(lexer, { throwOnError: false });

            // 2. Run the Parser
            // We pass -1 as cursorPosition because we are not in Autocomplete mode (no trap).
            // The parser will process the entire file and populate parser.messages with any errors found.
            parser.run(-1, contextVariables);

            // 3. Map Parser Messages to Monaco Markers
            // The Parser collects both Lexer errors (invalid tokens) and Syntax errors.
            parser.messages.forEach(msg => {
                // We use model.getPositionAt to convert the absolute character offsets (0-based)
                // into Monaco's Line/Column system (1-based).
                const start = model.getPositionAt(msg.span.start.offset);
                const end = model.getPositionAt(msg.span.end.offset);

                // Monaco expects the endColumn to be exclusive.
                // If start==end (zero width), we add 1 to make it visible.
                let endColumn = end.column + 1;
                if (start.lineNumber === end.lineNumber && start.column === endColumn) {
                    endColumn++;
                }

                markers.push({
                    severity: msg.type === 'Error' ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
                    startLineNumber: start.lineNumber,
                    startColumn: start.column,
                    endLineNumber: end.lineNumber,
                    endColumn: endColumn,
                    message: msg.message,
                    source: 'Scriban'
                });
            });

        } catch (e) {
            // 4. Panic Recovery with Location
            console.error("Scriban Validation Critical Error:", e);

            let startLine = 1;
            let startCol = 1;
            let endLine = 1;
            let endCol = 1;

            // [Fix] Try to locate the crash position using the parser's last known token
            if (parser && parser.token) {
                try {
                    const start = model.getPositionAt(parser.token.start.offset);
                    const end = model.getPositionAt(parser.token.end.offset);
                    startLine = start.lineNumber;
                    startCol = start.column;
                    endLine = end.lineNumber;
                    endCol = end.column + 1;
                } catch (posError) {
                    // Fallback if token positions are invalid
                }
            }

            markers.push({
                severity: monaco.MarkerSeverity.Error,
                startLineNumber: startLine,
                startColumn: startCol,
                endLineNumber: endLine,
                endColumn: endCol,
                message: "Internal Parser Error: " + (e.message || e)
            });
        }

        // 5. Update Editor
        if (model && !model.isDisposed()) {
            monaco.editor.setModelMarkers(model, "scriban-validator", markers);
        }
    }
}