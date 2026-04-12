'use strict';

const { compileCode } = require('../../../src/compiler');

/** Compile only the append transform. */
const compile = (code) => compileCode(code, { apis: ['append'] });

describe('transform: append', () => {
  describe('HTML string argument', () => {
    test('uses createElement instead of innerHTML', () => {
      const out = compile(`$('#el').append('<div>hi</div>');`);
      expect(out).toContain('createElement');
      expect(out).not.toContain('innerHTML');
    });

    test('calls appendChild on each matched element', () => {
      const out = compile(`$('#el').append('<span>test</span>');`);
      expect(out).toContain('appendChild');
      expect(out).toContain('querySelectorAll');
      expect(out).toContain('forEach');
    });

    test('sets attributes via setAttribute (not innerHTML)', () => {
      const out = compile(`$('#el').append('<div class="foo" id="bar">text</div>');`);
      expect(out).toContain('setAttribute');
      expect(out).toMatch(/setAttribute\(["']class["']/);
      expect(out).toMatch(/["']foo["']/);
      expect(out).toMatch(/setAttribute\(["']id["']/);
      expect(out).toMatch(/["']bar["']/);
      expect(out).not.toContain('innerHTML');
    });

    test('sets text content via createTextNode', () => {
      const out = compile(`$('#el').append('<p>hello world</p>');`);
      expect(out).toContain('createTextNode');
      expect(out).toMatch(/createTextNode\(["']hello world["']\)/);
    });

    test('handles nested HTML elements', () => {
      const out = compile(`$('#el').append('<div><span>nested</span></div>');`);
      expect(out).toContain('createElement');
      // Both div and span should be created
      const createElementCount = (out.match(/createElement/g) || []).length;
      expect(createElementCount).toBeGreaterThanOrEqual(2);
    });

    test('does not use innerHTML for any nested content', () => {
      const out = compile(`$('#el').append('<div><span class="x">text</span></div>');`);
      expect(out).not.toContain('innerHTML');
    });
  });

  describe('non-HTML argument', () => {
    test('passes variable directly to appendChild', () => {
      const out = compile(`$('#el').append(myElement);`);
      expect(out).toContain('appendChild');
      expect(out).toContain('myElement');
    });

    test('wraps in querySelectorAll forEach', () => {
      const out = compile(`$('#el').append(someNode);`);
      expect(out).toContain('querySelectorAll');
      expect(out).toContain('forEach');
    });
  });

  describe('edge cases', () => {
    test('leaves call untouched when no args provided', () => {
      const out = compile(`$('#el').append();`);
      expect(out).toContain('.append()');
    });

    test('works with jQuery() as well as $()', () => {
      const out = compile(`jQuery('#el').append('<i/>');`);
      expect(out).toContain('createElement');
    });

    test('does not transform other jQuery methods', () => {
      const out = compile(`$('#el').attr('a','b');`);
      expect(out).toContain('.attr(');
    });
  });
});
