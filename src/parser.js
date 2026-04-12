'use strict';

const fs = require('fs');
const babelParser = require('@babel/parser');

/**
 * Read the raw text content of a file from disk.
 *
 * @param {string} filePath - Absolute or relative path to the file
 * @returns {string} UTF-8 file contents
 */
function readFile(filePath) {
  return fs.readFileSync(filePath, 'utf-8');
}

/**
 * Parse a JavaScript source string into a Babel AST.
 * Accepts both modules and scripts; JSX syntax is enabled.
 *
 * @param {string} code - JavaScript source code
 * @returns {import('@babel/types').File} Babel File AST node
 */
function parseCode(code) {
  return babelParser.parse(code, {
    sourceType: 'unambiguous',
    plugins: ['jsx'],
  });
}

/**
 * Read a file from disk and parse it into a Babel AST.
 *
 * @param {string} filePath - Path to a .js file
 * @returns {import('@babel/types').File} Babel File AST node
 */
function parseFile(filePath) {
  return parseCode(readFile(filePath));
}

module.exports = { readFile, parseCode, parseFile };
