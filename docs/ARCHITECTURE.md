# Architecture & Porting Guide

This document describes the design decisions made when porting the Scriban C# engine to JavaScript.

## 1. Goal
The primary goal of `scriban-js` is **Static Analysis**. Unlike the C# library, this JS port does not currently include the *Runtime* (Evaluation) engine. It includes the **Lexer**, **Parser**, and **Syntax Tree**. This makes it lightweight and perfect for client-side validation.

## 2. Code Structure Map

We maintained a file structure similar to the C# source to make future updates easier.

| C# Source (Scriban/Parsing) | JS Port (src/parsing) | Responsibility |
| :--- | :--- | :--- |
| `Lexer.cs` | `Lexer.js` | Tokenizing text, handling interpolation state. |
| `Parser.cs` | `Parser.js` | Core state machine, cursor trapping, error logging. |
| `Parser.Terminals.cs` | `ParserTerminals.js` | Parsing literals, variables, strings. |
| `Parser.Expressions.cs` | `ParserExpressions.js` | Precedence climbing logic for math/logic. |
| `Parser.Statements.cs` | `ParserStatements.js` | Recursive descent for blocks (`if`, `for`). |

## 3. Design Patterns

### The Mixin Pattern
C# uses `partial class Parser` to split logic across files. JavaScript ES6 classes do not support this.
To solve this, we used a **Mixin Pattern**:
1.  `Parser.js` defines the class and state.
2.  `ParserExpressions.js` exports a plain object of methods.
3.  We use `Object.assign(Parser.prototype, ParserExpressionsMixin)` to merge them.

This preserves the shared state (`this.token`, `this.lexer`) exactly as it works in C#.

### The "Cursor Trap"
For Auto-completion, we cannot wait for the parser to finish or fail.
1.  We pass a `cursorPosition` to `parser.run()`.
2.  Inside `Parser.js -> nextToken()`, we check if the current token touches the cursor.
3.  If yes, we **throw a specific Exception** containing the current `blocks` stack and `scope`.
4.  The Completion Provider catches this and analyzes the stack to suggest relevant variables (e.g., local loop variables).

## 4. Omissions
*   **Async/Await:** Removed. Parsing is synchronous.
*   **Runtime Evaluation:** Methods like `Evaluate()` found in C# Syntax classes were removed to reduce bundle size.
*   **Attributes:** C# attributes like `[ScriptSyntax]` were converted to static metadata or removed.

## 5. Known Differences
*   **Numbers:** C# uses `long`/`double`/`decimal`. JS uses `Number` (double). Large 64-bit integers are parsed as `BigInt` where possible.
*   **Interfaces:** JS has no interfaces. We rely on Duck Typing and base classes (`ScriptNode`).