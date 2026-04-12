'use strict';

const fs = require('fs');
const path = require('path');
const _generate = require('@babel/generator');
const generate = _generate.default || _generate;

/**
 * Generate JavaScript source code from a Babel AST.
 *
 * @param {import('@babel/types').File} ast - Babel AST to serialize
 * @param {string} originalCode - Original source (used to preserve formatting context)
 * @returns {string} Generated JavaScript source string
 */
function generateCode(ast, originalCode) {
  const result = generate(ast, {}, originalCode);
  return result.code;
}

/**
 * Write a string to a file, creating any missing parent directories.
 *
 * @param {string} filePath - Destination file path
 * @param {string} content - Content to write
 */
function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf-8');
}

module.exports = { generateCode, writeFile };
