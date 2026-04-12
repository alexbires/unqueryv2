'use strict';

const { parseDocument } = require('htmlparser2');
const t = require('@babel/types');
const { buildAppendChild } = require('./ast-helpers');

/**
 * Check whether a string appears to be an HTML snippet (starts with `<`).
 *
 * @param {string} str
 * @returns {boolean}
 */
function isHtmlString(str) {
  return typeof str === 'string' && str.trimStart().startsWith('<');
}

/**
 * Build a `var name = document.createElement('tag')` declaration.
 *
 * @param {string} varName
 * @param {string} tagName
 * @returns {import('@babel/types').VariableDeclaration}
 */
function makeCreateElement(varName, tagName) {
  return t.variableDeclaration('var', [
    t.variableDeclarator(
      t.identifier(varName),
      t.callExpression(
        t.memberExpression(t.identifier('document'), t.identifier('createElement')),
        [t.stringLiteral(tagName)]
      )
    ),
  ]);
}

/**
 * Build a `var name = document.createTextNode('text')` declaration.
 *
 * @param {string} varName
 * @param {string} text
 * @returns {import('@babel/types').VariableDeclaration}
 */
function makeCreateTextNode(varName, text) {
  return t.variableDeclaration('var', [
    t.variableDeclarator(
      t.identifier(varName),
      t.callExpression(
        t.memberExpression(t.identifier('document'), t.identifier('createTextNode')),
        [t.stringLiteral(text)]
      )
    ),
  ]);
}

/**
 * Build a `name.setAttribute('attr', 'value')` expression statement.
 *
 * @param {string} varName
 * @param {string} attr
 * @param {string} value
 * @returns {import('@babel/types').ExpressionStatement}
 */
function makeSetAttribute(varName, attr, value) {
  return t.expressionStatement(
    t.callExpression(
      t.memberExpression(t.identifier(varName), t.identifier('setAttribute')),
      [t.stringLiteral(attr), t.stringLiteral(value)]
    )
  );
}

/**
 * Recursively build AST statements for an htmlparser2 element node.
 * Uses createElement/createTextNode/setAttribute/appendChild — never innerHTML.
 * Handles nested elements and mixed text+element content.
 *
 * @param {Object} element - htmlparser2 tag node
 * @param {string} varPrefix - Prefix for generated variable names
 * @param {{ n: number }} counter - Shared counter for unique variable names
 * @returns {{ stmts: import('@babel/types').Statement[], varName: string }}
 */
function buildElementTree(element, varPrefix, counter) {
  const varName = `${varPrefix}${counter.n++}`;
  const stmts = [makeCreateElement(varName, element.name)];

  for (const [attr, val] of Object.entries(element.attribs || {})) {
    stmts.push(makeSetAttribute(varName, attr, val));
  }

  for (const child of element.children || []) {
    if (child.type === 'text' && child.data.trim()) {
      const textVar = `${varPrefix}${counter.n++}`;
      stmts.push(makeCreateTextNode(textVar, child.data));
      stmts.push(buildAppendChild(varName, textVar));
    } else if (child.type === 'tag') {
      const childResult = buildElementTree(child, varPrefix, counter);
      stmts.push(...childResult.stmts);
      stmts.push(buildAppendChild(varName, childResult.varName));
    }
  }

  return { stmts, varName };
}

/**
 * Parse an HTML string and generate AST statements that recreate the root element
 * using DOM APIs (no innerHTML). Only the first root element is processed.
 *
 * @param {string} html - Simple HTML string, e.g. `'<div class="foo">bar</div>'`
 * @param {string} varPrefix - Prefix for generated variable names (e.g. `'_child'`)
 * @returns {{ stmts: import('@babel/types').Statement[], varName: string } | null}
 *   Returns null if no root element can be found in the HTML string.
 */
function buildFromHtmlString(html, varPrefix) {
  const doc = parseDocument(html);
  const root = doc.children.find((c) => c.type === 'tag');
  if (!root) return null;

  return buildElementTree(root, varPrefix, { n: 0 });
}

module.exports = { isHtmlString, buildFromHtmlString };
