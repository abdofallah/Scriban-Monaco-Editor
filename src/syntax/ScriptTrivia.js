// syntax/ScriptTrivia.js

export const ScriptTriviaType = {
    Empty: 0,
    Whitespace: 1,
    WhitespaceFull: 2,
    Comment: 3,
    Comma: 4,
    CommentMulti: 5,
    NewLine: 6,
    SemiColon: 7,
};

export class ScriptTrivia {
    constructor(span, type, text) {
        /** @type {{ start: number, end: number }} */
        this.span = span || { start: 0, end: 0 };
        this.type = type;
        this.text = text;
    }
}