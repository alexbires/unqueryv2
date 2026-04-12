'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { compileCode, compileFile, compileDirectory } = require('../../src/compiler');

describe('compiler', () => {
  describe('compileCode', () => {
    test('returns a string', () => {
      expect(typeof compileCode('var x = 1;')).toBe('string');
    });

    test('compiles attr setter', () => {
      const out = compileCode(`$('#el').attr('data-x', 'val');`);
      expect(out).toContain('querySelectorAll');
      expect(out).toContain('setAttribute');
    });

    test('compiles append with HTML string', () => {
      const out = compileCode(`$('#el').append('<div>hi</div>');`);
      expect(out).toContain('createElement');
      expect(out).toContain('appendChild');
      expect(out).not.toContain('innerHTML');
    });

    test('compiles before with HTML string', () => {
      const out = compileCode(`$('#el').before('<p>hi</p>');`);
      expect(out).toContain('createElement');
      expect(out).toContain('insertBefore');
      expect(out).not.toContain('innerHTML');
    });

    test('respects apis option — skips unspecified transforms', () => {
      const out = compileCode(`$('#el').append('<span/>');`, { apis: ['attr'] });
      expect(out).toContain('append'); // not compiled
      expect(out).not.toContain('appendChild');
    });

    test('defaults to all three built-in apis when option is omitted', () => {
      const code = `$('#a').attr('k','v');\n$('#b').append('<i/>');\n$('#c').before('<b/>');`;
      const out = compileCode(code);
      expect(out).toContain('setAttribute');
      expect(out).toContain('appendChild');
      expect(out).toContain('insertBefore');
    });

    test('does not mutate original source string', () => {
      const src = `$('#el').attr('x','y');`;
      compileCode(src);
      expect(src).toBe(`$('#el').attr('x','y');`);
    });
  });

  describe('compileFile', () => {
    test('writes compiled output to outputPath', () => {
      const inputFile = path.join(os.tmpdir(), 'unquery-in.js');
      const outputFile = path.join(os.tmpdir(), 'unquery-out.js');
      fs.writeFileSync(inputFile, `$('#x').attr('a','b');`, 'utf-8');

      compileFile(inputFile, outputFile);

      const result = fs.readFileSync(outputFile, 'utf-8');
      expect(result).toContain('setAttribute');
      fs.unlinkSync(inputFile);
      fs.unlinkSync(outputFile);
    });

    test('overwrites input file when outputPath is omitted', () => {
      const tmpFile = path.join(os.tmpdir(), 'unquery-overwrite.js');
      fs.writeFileSync(tmpFile, `$('#x').attr('a','b');`, 'utf-8');

      compileFile(tmpFile);

      const result = fs.readFileSync(tmpFile, 'utf-8');
      expect(result).toContain('setAttribute');
      fs.unlinkSync(tmpFile);
    });
  });

  describe('compileDirectory', () => {
    test('compiles all .js files in a directory', async () => {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unquery-dir-'));
      const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'unquery-out-'));
      fs.writeFileSync(path.join(tmpDir, 'a.js'), `$('#x').attr('k','v');`, 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'b.js'), `$('#y').append('<span/>');`, 'utf-8');

      await compileDirectory(tmpDir, outDir);

      const aOut = fs.readFileSync(path.join(outDir, 'a.js'), 'utf-8');
      const bOut = fs.readFileSync(path.join(outDir, 'b.js'), 'utf-8');
      expect(aOut).toContain('setAttribute');
      expect(bOut).toContain('appendChild');

      fs.rmSync(tmpDir, { recursive: true });
      fs.rmSync(outDir, { recursive: true });
    });
  });
});
