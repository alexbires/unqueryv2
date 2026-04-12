'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { readFile, parseCode, parseFile } = require('../../src/parser');

describe('parser', () => {
  describe('readFile', () => {
    test('returns file contents as a string', () => {
      const tmpFile = path.join(os.tmpdir(), 'unquery-test-read.js');
      fs.writeFileSync(tmpFile, 'var x = 1;', 'utf-8');
      expect(readFile(tmpFile)).toBe('var x = 1;');
      fs.unlinkSync(tmpFile);
    });

    test('throws when file does not exist', () => {
      expect(() => readFile('/nonexistent/path/file.js')).toThrow();
    });
  });

  describe('parseCode', () => {
    test('returns a Babel File AST node', () => {
      const ast = parseCode('var x = 1;');
      expect(ast.type).toBe('File');
      expect(ast.program).toBeDefined();
    });

    test('parses an expression statement', () => {
      const ast = parseCode('console.log("hello");');
      const stmt = ast.program.body[0];
      expect(stmt.type).toBe('ExpressionStatement');
    });

    test('handles multiple statements', () => {
      const ast = parseCode('var a = 1;\nvar b = 2;');
      expect(ast.program.body).toHaveLength(2);
    });

    test('parses JSX without throwing', () => {
      expect(() => parseCode('var el = <div />;')).not.toThrow();
    });

    test('parses ES module syntax', () => {
      const ast = parseCode('import x from "y";');
      expect(ast.program.body[0].type).toBe('ImportDeclaration');
    });

    test('throws on invalid syntax', () => {
      expect(() => parseCode('var = ;')).toThrow();
    });
  });

  describe('parseFile', () => {
    test('reads and parses a file into an AST', () => {
      const tmpFile = path.join(os.tmpdir(), 'unquery-test-parse.js');
      fs.writeFileSync(tmpFile, 'var x = 42;', 'utf-8');
      const ast = parseFile(tmpFile);
      expect(ast.type).toBe('File');
      fs.unlinkSync(tmpFile);
    });
  });
});
