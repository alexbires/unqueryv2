'use strict';

const t = require('@babel/types');

/**
 * Build a `document.querySelectorAll(selector).forEach(function(_el) { ...body })` statement.
 *
 * @param {import('@babel/types').Node} selectorNode - The selector expression passed to $()
 * @param {import('@babel/types').Statement[]} bodyStmts - Statements inside the forEach callback
 * @returns {import('@babel/types').ExpressionStatement}
 */
function buildForEach(selectorNode, bodyStmts) {
  return t.expressionStatement(
    t.callExpression(
      t.memberExpression(
        t.callExpression(
          t.memberExpression(t.identifier('document'), t.identifier('querySelectorAll')),
          [selectorNode]
        ),
        t.identifier('forEach')
      ),
      [
        t.functionExpression(
          null,
          [t.identifier('_el')],
          t.blockStatement(bodyStmts)
        ),
      ]
    )
  );
}

/**
 * Build a `parent.appendChild(child)` expression statement.
 *
 * @param {string} parentVar - Variable name of the parent element
 * @param {string} childVar - Variable name of the child element
 * @returns {import('@babel/types').ExpressionStatement}
 */
function buildAppendChild(parentVar, childVar) {
  return t.expressionStatement(
    t.callExpression(
      t.memberExpression(t.identifier(parentVar), t.identifier('appendChild')),
      [t.identifier(childVar)]
    )
  );
}

/**
 * Check whether a CallExpression node is a jQuery $() or jQuery() call.
 *
 * @param {import('@babel/types').Node} node
 * @returns {boolean}
 */
function isJQueryCall(node) {
  return (
    t.isCallExpression(node) &&
    (t.isIdentifier(node.callee, { name: '$' }) ||
      t.isIdentifier(node.callee, { name: 'jQuery' }))
  );
}

/**
 * Extract jQuery call metadata from a node of the form `$(selector).method(args)`.
 * Returns null if the node does not match that pattern.
 *
 * @param {import('@babel/types').Node} node
 * @returns {{ method: string, selector: import('@babel/types').Node, args: import('@babel/types').Node[] } | null}
 */
function matchJQueryCall(node) {
  if (!t.isCallExpression(node)) return null;
  if (!t.isMemberExpression(node.callee)) return null;
  if (!isJQueryCall(node.callee.object)) return null;
  if (!t.isIdentifier(node.callee.property)) return null;
  if (!node.callee.object.arguments.length) return null;

  return {
    method: node.callee.property.name,
    selector: node.callee.object.arguments[0],
    args: node.arguments,
  };
}

module.exports = { buildForEach, buildAppendChild, matchJQueryCall };
