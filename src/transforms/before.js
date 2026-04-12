'use strict';

const t = require('@babel/types');
const { buildForEach } = require('../utils/ast-helpers');
const { isHtmlString, buildFromHtmlString } = require('../utils/html-builder');

/** jQuery method name handled by this transform. */
const name = 'before';

/**
 * Transform `$(selector).before(content)` to vanilla JS.
 *
 * - HTML string argument: parsed into createElement/setAttribute/createTextNode calls,
 *   then inserted with parentNode.insertBefore. No innerHTML is used.
 * - Non-HTML argument (variable, expression): passed directly to insertBefore.
 *
 * Returns an array containing one ExpressionStatement (always a statement, never inline).
 * Returns null if args are missing.
 *
 * @param {{ selector: import('@babel/types').Node, args: import('@babel/types').Node[] }} match
 * @returns {import('@babel/types').Statement[] | null}
 */
function transform({ selector, args }) {
  if (args.length === 0) return null;
  const contentNode = args[0];

  if (t.isStringLiteral(contentNode) && isHtmlString(contentNode.value)) {
    return buildBeforeFromHtml(selector, contentNode.value);
  }

  return buildBeforeFromNode(selector, contentNode);
}

/**
 * Build the `parentNode.insertBefore(newNode, _el)` expression statement.
 *
 * @param {import('@babel/types').Node} newNodeExpr - Expression for the new sibling node
 * @returns {import('@babel/types').ExpressionStatement}
 */
function buildInsertBefore(newNodeExpr) {
  return t.expressionStatement(
    t.callExpression(
      t.memberExpression(
        t.memberExpression(t.identifier('_el'), t.identifier('parentNode')),
        t.identifier('insertBefore')
      ),
      [newNodeExpr, t.identifier('_el')]
    )
  );
}

/**
 * Build forEach that parses an HTML string into elements and inserts them before each match.
 *
 * @param {import('@babel/types').Node} selector
 * @param {string} html
 * @returns {import('@babel/types').Statement[]}
 */
function buildBeforeFromHtml(selector, html) {
  const result = buildFromHtmlString(html, '_sibling');
  if (!result) return buildBeforeFromNode(selector, t.stringLiteral(html));

  const body = [
    ...result.stmts,
    buildInsertBefore(t.identifier(result.varName)),
  ];
  return [buildForEach(selector, body)];
}

/**
 * Build forEach that directly inserts a node/expression before each match.
 *
 * @param {import('@babel/types').Node} selector
 * @param {import('@babel/types').Node} contentNode
 * @returns {import('@babel/types').Statement[]}
 */
function buildBeforeFromNode(selector, contentNode) {
  return [buildForEach(selector, [buildInsertBefore(contentNode)])];
}

module.exports = { name, transform };
