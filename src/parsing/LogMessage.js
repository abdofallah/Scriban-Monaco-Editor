// parsing/LogMessage.js
export const ParserMessageType = {
    Error: 'Error',
    Warning: 'Warning'
};

export class LogMessage {
    constructor(type, span, message) {
        this.type = type; // ParserMessageType
        this.span = span; // SourceSpan
        this.message = message;
    }

    toString() {
        return `${this.span.toStringSimple()} : ${this.type.toLowerCase()} : ${this.message || ''}`;
    }
}