// parsing/LexerOptions.js
import { ScriptMode } from './ScriptMode.js';
import { ScriptLang } from './ScriptLang.js';
import { TextPosition } from './TextPosition.js';

export class LexerOptions {
    constructor() {
        this.frontMatterMarker = "+++";
        this.mode = ScriptMode.Default;
        this.lang = ScriptLang.Default;
        this.enableIncludeImplicitString = false;
        this.startPosition = new TextPosition(0, 0, 0);
        this.keepTrivia = false;
    }

    static get default() {
        return new LexerOptions();
    }
}