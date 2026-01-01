// parsing/Token.js
import { TokenType } from './TokenType.js';
import { TextPosition } from './TextPosition.js';

export class Token {
    /**
     * @param {string} type - TokenType
     * @param {TextPosition} start 
     * @param {TextPosition} end 
     */
    constructor(type, start, end) {
        this.type = type;
        this.start = start;
        this.end = end;
    }

    static get eof() {
        return new Token(TokenType.Eof, TextPosition.eof, TextPosition.eof);
    }

    toString() {
        return `${this.type}(${this.start}:${this.end})`;
    }

    getText(text) {
        if (this.type === TokenType.Eof) return "<eof>";
        if (this.start.offset < text.length && this.end.offset < text.length) {
            return text.substring(this.start.offset, this.end.offset + 1);
        }
        return "<error>";
    }
}