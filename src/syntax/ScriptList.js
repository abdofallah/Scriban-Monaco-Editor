/**
 * /syntax/ScriptList.js
 * 
 * Manages a list of child ScriptNodes, ensuring parent-child relationships are maintained.
 * Corresponds to C# ScriptList<T>.
 */
import { ScriptNode } from './ScriptNode.js';

export class ScriptList extends ScriptNode {
    constructor() {
        super();
        /** @private @type {ScriptNode[]} */
        this._children = [];
    }

    get length() {
        return this._children.length;
    }

    /**
     * Adds a node to the list and sets its parent.
     * @param {ScriptNode} node 
     */
    add(node) {
        if (!node) throw new Error("Cannot add a null node.");
        if (node.parent) throw new Error("Cannot add a node that already has a parent.");

        this._children.push(node);
        node.parent = this;
    }

    /**
     * Gets a node at a specific index.
     * @param {number} index 
     */
    get(index) {
        return this._children[index];
    }

    /**
     * Implements the iterable protocol to allow `for...of` loops.
     */
    *[Symbol.iterator]() {
        for (const child of this._children) {
            yield child;
        }
    }

    *children() {
        yield* this;
    }
}