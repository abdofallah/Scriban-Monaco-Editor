// parsing/TextPosition.js
export class TextPosition {
    /**
     * @param {number} offset - Absolute character index
     * @param {number} line - Line number (0-based)
     * @param {number} column - Column number (0-based)
     */
    constructor(offset, line, column) {
        this.offset = offset;
        this.line = line;
        this.column = column;
    }

    static get eof() {
        return new TextPosition(-1, -1, -1);
    }

    nextColumn(offset = 1) {
        return new TextPosition(this.offset + offset, this.line, this.column + offset);
    }

    nextLine(offset = 1) {
        return new TextPosition(this.offset + offset, this.line + offset, 0);
    }

    toString() {
        return `(${this.offset}:${this.line},${this.column})`;
    }

    toStringSimple() {
        return `${this.line + 1},${this.column + 1}`;
    }

    equals(other) {
        return other && this.offset === other.offset && this.line === other.line && this.column === other.column;
    }
}