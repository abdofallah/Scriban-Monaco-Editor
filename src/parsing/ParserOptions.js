// parsing/ParserOptions.js
export class ParserOptions {
    constructor() {
        this.expressionDepthLimit = null; // null = no limit
        this.liquidFunctionsToScriban = false;
        this.parseFloatAsDecimal = false;
        this.throwOnError = false;
    }
}