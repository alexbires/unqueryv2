'use strict';

const t = require('@babel/types');
const { buildForEach } = require('../utils/ast-helpers');
const { isHtmlString, buildFromHtmlString } = require('../utils/html-builder');

/** jQuery method name handled by this transform. */
const name = 'append';

/**
 * Transform `$(selector).append(content)` to vanilla JS.
 *
 * - HTML string argument: parsed into createElement/setAttribute/createTextNode calls,
 *   then appended with appendChild. No innerHTML is used.
 * - Non-HTML argument (variable, expression): passed directly to appendChild.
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
    return buildAppendFromHtml(selector, contentNode.value);
  }

  return buildAppendFromNode(selector, contentNode);
}

/**
 * Build forEach that parses an HTML string into elements and appends them.
 *
 * @param {import('@babel/types').Node} selector
 * @param {string} html
 * @returns {import('@babel/types').Statement[]}
 */
function buildAppendFromHtml(selector, html) {
  const result = buildFromHtmlString(html, '_child');
  if (!result) return buildAppendFromNode(selector, t.stringLiteral(html));

  const body = [
    ...result.stmts,
    t.expressionStatement(
      t.callExpression(
        t.memberExpression(t.identifier('_el'), t.identifier('appendChild')),
        [t.identifier(result.varName)]
      )
    ),
  ];
  return [buildForEach(selector, body)];
}

/**
 * Build forEach that directly appends a node/expression.
 *
 * @param {import('@babel/types').Node} selector
 * @param {import('@babel/types').Node} contentNode
 * @returns {import('@babel/types').Statement[]}
 */
function buildAppendFromNode(selector, contentNode) {
  const appendStmt = t.expressionStatement(
    t.callExpression(
      t.memberExpression(t.identifier('_el'), t.identifier('appendChild')),
      [contentNode]
    )
  );
  return [buildForEach(selector, [appendStmt])];
}

module.exports = { name, transform };
