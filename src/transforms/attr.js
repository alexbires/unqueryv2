'use strict';

const t = require('@babel/types');
const { buildForEach } = require('../utils/ast-helpers');

/** jQuery method name handled by this transform. */
const name = 'attr';

/**
 * Transform `$(selector).attr(name)` → `document.querySelector(selector).getAttribute(name)`
 * Transform `$(selector).attr(name, value)` → `document.querySelectorAll(selector).forEach(...setAttribute...)`
 *
 * Returns a single expression node for the getter (can be used inline),
 * or an array containing one ExpressionStatement for the setter.
 * Returns null if args are missing.
 *
 * @param {{ selector: import('@babel/types').Node, args: import('@babel/types').Node[] }} match
 * @returns {import('@babel/types').Node | import('@babel/types').Node[] | null}
 */
function transform({ selector, args }) {
  if (args.length === 0) return null;
  if (args.length === 1) return buildGetter(selector, args[0]);
  return [buildSetter(selector, args[0], args[1])];
}

/**
 * Build: `document.querySelector(selector).getAttribute(name)`
 *
 * @param {import('@babel/types').Node} selector
 * @param {import('@babel/types').Node} nameNode
 * @returns {import('@babel/types').CallExpression}
 */
function buildGetter(selector, nameNode) {
  return t.callExpression(
    t.memberExpression(
      t.callExpression(
        t.memberExpression(t.identifier('document'), t.identifier('querySelector')),
        [selector]
      ),
      t.identifier('getAttribute')
    ),
    [nameNode]
  );
}

/**
 * Build: `document.querySelectorAll(selector).forEach(function(_el) { _el.setAttribute(name, value); })`
 *
 * @param {import('@babel/types').Node} selector
 * @param {import('@babel/types').Node} nameNode
 * @param {import('@babel/types').Node} valueNode
 * @returns {import('@babel/types').ExpressionStatement}
 */
function buildSetter(selector, nameNode, valueNode) {
  const setAttrStmt = t.expressionStatement(
    t.callExpression(
      t.memberExpression(t.identifier('_el'), t.identifier('setAttribute')),
      [nameNode, valueNode]
    )
  );
  return buildForEach(selector, [setAttrStmt]);
}

module.exports = { name, transform };
