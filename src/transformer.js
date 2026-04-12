'use strict';

const _traverse = require('@babel/traverse');
const traverse = _traverse.default || _traverse;
const { matchJQueryCall } = require('./utils/ast-helpers');

/**
 * Walk a Babel AST and replace jQuery call expressions with vanilla JS equivalents.
 * The AST is mutated in place.
 *
 * @param {import('@babel/types').File} ast - Parsed Babel AST
 * @param {Object.<string, { name: string, transform: Function }>} transforms
 *   Active transforms keyed by jQuery method name
 * @returns {import('@babel/types').File} The mutated AST (same reference)
 */
function transformAst(ast, transforms) {
  traverse(ast, buildVisitor(transforms));
  return ast;
}

/**
 * Build a Babel visitor that matches `$(selector).method(args)` call expressions
 * and delegates to the appropriate transform.
 *
 * @param {Object.<string, { transform: Function }>} transforms
 * @returns {Object} Babel visitor object
 */
function buildVisitor(transforms) {
  return {
    CallExpression(path) {
      const match = matchJQueryCall(path.node);
      if (!match || !transforms[match.method]) return;

      const result = transforms[match.method].transform(match);
      if (result == null) return;

      applyResult(path, result);
    },
  };
}

/**
 * Apply a transform result to the current AST path.
 *
 * - Array of statements: find the nearest ancestor statement and replace it
 *   with the array, allowing a single jQuery call to expand to multiple statements.
 * - Single expression node: replace the CallExpression directly (covers getter patterns
 *   used inline, e.g. inside variable declarations or return statements).
 *
 * @param {import('@babel/traverse').NodePath} path - Path of the matched CallExpression
 * @param {import('@babel/types').Node | import('@babel/types').Node[]} result
 */
function applyResult(path, result) {
  if (Array.isArray(result)) {
    const stmtPath = path.findParent((p) => p.isStatement());
    if (stmtPath) stmtPath.replaceWithMultiple(result);
  } else {
    path.replaceWith(result);
  }
}

module.exports = { transformAst };
