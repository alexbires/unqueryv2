'use strict';

const { compileCode } = require('../../../src/compiler');

/** Compile only the attr transform. */
const compile = (code) => compileCode(code, { apis: ['attr'] });

describe('transform: attr', () => {
  describe('getter — $(selector).attr(name)', () => {
    test('uses querySelector (not querySelectorAll)', () => {
      const out = compile(`$('#el').attr('class');`);
      expect(out).toContain('querySelector(');
      expect(out).not.toContain('querySelectorAll');
    });

    test('calls getAttribute with the provided name', () => {
      const out = compile(`$('#el').attr('class');`);
      expect(out).toContain('getAttribute');
      expect(out).toContain("'class'");
    });

    test('can be used inline in a variable declaration', () => {
      const out = compile(`var cls = $('#el').attr('class');`);
      expect(out).toContain('var cls');
      expect(out).toContain('getAttribute');
    });

    test('does not call setAttribute', () => {
      const out = compile(`$('#el').attr('class');`);
      expect(out).not.toContain('setAttribute');
    });
  });

  describe('setter — $(selector).attr(name, value)', () => {
    test('uses querySelectorAll', () => {
      const out = compile(`$('#el').attr('data-x', '1');`);
      expect(out).toContain('querySelectorAll');
    });

    test('wraps setAttribute in a forEach', () => {
      const out = compile(`$('#el').attr('data-x', '1');`);
      expect(out).toContain('forEach');
      expect(out).toContain('setAttribute');
    });

    test('passes correct name and value to setAttribute', () => {
      const out = compile(`$('#el').attr('data-x', 'hello');`);
      expect(out).toContain("'data-x'");
      expect(out).toContain("'hello'");
    });

    test('uses variable value when value is an identifier', () => {
      const out = compile(`$('#el').attr('data-x', myVar);`);
      expect(out).toContain('myVar');
      expect(out).toContain('setAttribute');
    });

    test('does not use innerHTML', () => {
      const out = compile(`$('#el').attr('html', '<b>bad</b>');`);
      expect(out).not.toContain('innerHTML');
    });
  });

  describe('edge cases', () => {
    test('leaves call untouched when no args provided', () => {
      const out = compile(`$('#el').attr();`);
      expect(out).toContain('.attr()');
    });

    test('works with jQuery() as well as $()', () => {
      const out = compile(`jQuery('#el').attr('data-x', '1');`);
      expect(out).toContain('setAttribute');
    });

    test('does not transform other jQuery methods', () => {
      const out = compile(`$('#el').css('color', 'red');`);
      expect(out).toContain('.css(');
    });
  });
});
