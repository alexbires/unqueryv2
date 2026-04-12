'use strict';

const { compileCode } = require('../../../src/compiler');

/** Compile only the before transform. */
const compile = (code) => compileCode(code, { apis: ['before'] });

describe('transform: before', () => {
  describe('HTML string argument', () => {
    test('uses createElement instead of innerHTML', () => {
      const out = compile(`$('#el').before('<p>hi</p>');`);
      expect(out).toContain('createElement');
      expect(out).not.toContain('innerHTML');
    });

    test('calls insertBefore on parentNode', () => {
      const out = compile(`$('#el').before('<p>hi</p>');`);
      expect(out).toContain('parentNode');
      expect(out).toContain('insertBefore');
    });

    test('wraps in querySelectorAll forEach', () => {
      const out = compile(`$('#el').before('<p>hi</p>');`);
      expect(out).toContain('querySelectorAll');
      expect(out).toContain('forEach');
    });

    test('passes _el as the reference node to insertBefore', () => {
      const out = compile(`$('#el').before('<p>hi</p>');`);
      // insertBefore(newNode, _el) — _el must appear as second argument
      expect(out).toContain('insertBefore');
      expect(out).toContain('_el');
    });

    test('sets attributes via setAttribute', () => {
      const out = compile(`$('#el').before('<div class="sibling" data-x="1">text</div>');`);
      expect(out).toContain('setAttribute');
      expect(out).toMatch(/setAttribute\(["']class["']/);
      expect(out).toMatch(/["']sibling["']/);
      expect(out).not.toContain('innerHTML');
    });

    test('sets text content via createTextNode', () => {
      const out = compile(`$('#el').before('<p>hello</p>');`);
      expect(out).toContain('createTextNode');
      expect(out).toMatch(/createTextNode\(["']hello["']\)/);
    });

    test('handles nested HTML without innerHTML', () => {
      const out = compile(`$('#el').before('<div><em>note</em></div>');`);
      expect(out).not.toContain('innerHTML');
      const createElementCount = (out.match(/createElement/g) || []).length;
      expect(createElementCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('non-HTML argument', () => {
    test('passes variable directly to insertBefore', () => {
      const out = compile(`$('#el').before(myNode);`);
      expect(out).toContain('insertBefore');
      expect(out).toContain('myNode');
    });

    test('wraps in querySelectorAll forEach', () => {
      const out = compile(`$('#el').before(existingEl);`);
      expect(out).toContain('querySelectorAll');
      expect(out).toContain('forEach');
    });
  });

  describe('edge cases', () => {
    test('leaves call untouched when no args provided', () => {
      const out = compile(`$('#el').before();`);
      expect(out).toContain('.before()');
    });

    test('works with jQuery() as well as $()', () => {
      const out = compile(`jQuery('#el').before('<b/>');`);
      expect(out).toContain('insertBefore');
    });

    test('does not transform other jQuery methods', () => {
      const out = compile(`$('#el').append('<span/>');`);
      expect(out).toContain('.append(');
    });
  });
});
