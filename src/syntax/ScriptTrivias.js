// syntax/ScriptTrivias.js
export class ScriptTrivias {
    constructor() {
        /** @type {ScriptTrivia[]} */
        this.before = [];
        /** @type {ScriptTrivia[]} */
        this.after = [];
    }

    addBefore(trivia) { this.before.push(trivia); }
    addAfter(trivia) { this.after.push(trivia); }
}