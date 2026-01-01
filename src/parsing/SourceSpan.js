// parsing/SourceSpan.js
import { TextPosition } from './TextPosition.js';

export class SourceSpan {
    /**
     * @param {string} fileName 
     * @param {TextPosition} start 
     * @param {TextPosition} end 
     */
    constructor(fileName, start, end) {
        this.fileName = fileName;
        this.start = start;
        this.end = end;
    }

    get length() {
        return this.end.offset - this.start.offset + 1;
    }

    get isEmpty() {
        return !this.fileName;
    }

    toString() {
        return `${this.fileName}(${this.start})-(${this.end})`;
    }

    toStringSimple() {
        return `${this.fileName}(${this.start.toStringSimple()})`;
    }
}