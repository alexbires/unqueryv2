'use strict';

const path = require('path');
const fg = require('fast-glob');
const { parseCode, parseFile, readFile } = require('./parser');
const { transformAst } = require('./transformer');
const { generateCode, writeFile } = require('./writer');
const { getTransforms, DEFAULT_APIS } = require('./transforms');

/**
 * Compile a JavaScript source string that may contain jQuery, returning vanilla JS.
 *
 * @param {string} code - Source code with jQuery calls
 * @param {{ apis?: string[] }} [options]
 * @returns {string} Compiled vanilla JavaScript
 */
function compileCode(code, options = {}) {
  const transforms = getTransforms(options.apis || DEFAULT_APIS);
  const ast = parseCode(code);
  transformAst(ast, transforms);
  return generateCode(ast, code);
}

/**
 * Compile a single JavaScript file, writing the result to `outputPath`.
 * If `outputPath` is omitted the source file is overwritten.
 *
 * @param {string} inputPath - Source file path
 * @param {string} [outputPath] - Destination path (defaults to inputPath)
 * @param {{ apis?: string[] }} [options]
 */
function compileFile(inputPath, outputPath, options = {}) {
  const code = readFile(inputPath);
  const compiled = compileCode(code, options);
  writeFile(outputPath || inputPath, compiled);
}

/**
 * Compile all `.js` files found under `inputDir`, writing results to `outputDir`.
 * If `outputDir` is omitted the source files are overwritten in place.
 *
 * @param {string} inputDir - Root directory to scan
 * @param {string} [outputDir] - Output directory (defaults to inputDir)
 * @param {{ apis?: string[], pattern?: string }} [options]
 * @returns {Promise<void>}
 */
async function compileDirectory(inputDir, outputDir, options = {}) {
  const pattern = options.pattern || '**/*.js';
  const files = await fg(pattern, { cwd: inputDir, absolute: true });
  const destDir = outputDir || inputDir;

  for (const file of files) {
    const relative = path.relative(inputDir, file);
    compileFile(file, path.join(destDir, relative), options);
  }
}

module.exports = { compileCode, compileFile, compileDirectory };
