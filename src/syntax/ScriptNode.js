/**
 * /syntax/ScriptNode.js
 * 
 * Base class for all Abstract Syntax Tree nodes. Corresponds to C# ScriptNode.cs.
 * Manages parent-child relationships and source code spans.
 */
export class ScriptNode {
    constructor() {
        /** @type {{ start: number, end: number }} */
        this.span = { start: 0, end: 0 };
        /** @type {ScriptNode | null} */
        this.parent = null;
    }

    /**
     * A helper to correctly parent a child node to this node.
     * This is the JS port of the C# `ParentToThis` method.
     * @protected
     * @param {string} fieldName - The name of the field on `this` to update (e.g., '_body').
     * @param {ScriptNode} newNode - The new child node.
     */
    _parentToThis(fieldName, newNode) {
        const oldNode = this[fieldName];
        if (newNode === oldNode) return;

        if (newNode && newNode.parent) {
            throw new Error("Cannot add a node that already has a parent.");
        }

        if (oldNode) {
            oldNode.parent = null;
        }

        if (newNode) {
            newNode.parent = this;
        }

        this[fieldName] = newNode;
    }

    /**
     * An iterator for walking through the direct children of this node.
     * Needs to be implemented by subclasses.
     */
    *children() {
        // Subclasses will 'yield' their child nodes here.
    }

    /**
     * Placeholder for the visitor pattern, used for tree traversal.
     * @param {any} visitor 
     */
    accept(visitor) {
        throw new Error(`Accept method not implemented for ${this.constructor.name}`);
    }
}