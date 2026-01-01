/**
 * /syntax/ScriptPage.js
 * 
 * The root node of the entire syntax tree.
 */
import { ScriptNode } from './ScriptNode.js';
import { ScriptList } from './ScriptList.js';

export class ScriptPage extends ScriptNode {
    constructor() {
        super();
        /** @private */
        this._frontMatter = null;
        /** @private */
        this._body = null;
    }

    get frontMatter() {
        return this._frontMatter;
    }

    set frontMatter(value) {
        this._parentToThis('_frontMatter', value);
    }

    get body() {
        return this._body;
    }

    set body(value) {
        this._parentToThis('_body', value);
    }

    *children() {
        if (this.frontMatter) yield this.frontMatter;
        if (this.body) yield this.body;
    }
}