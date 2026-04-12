'use strict';

const { parseCode } = require('../../src/parser');
const { transformAst } = require('../../src/transformer');
const { getTransforms, DEFAULT_APIS } = require('../../src/transforms');
const { generateCode } = require('../../src/writer');

/** Compile code with the given API list (defaults to all). */
function compile(code, apis = DEFAULT_APIS) {
  const ast = parseCode(code);
  transformAst(ast, getTransforms(apis));
  return generateCode(ast, code);
}

describe('transformer', () => {
  test('leaves non-jQuery code unchanged', () => {
    const code = 'document.getElementById("x").setAttribute("class", "foo");';
    expect(compile(code)).toContain('getElementById');
  });

  test('transforms $(selector).attr(name, value)', () => {
    const out = compile(`$('#x').attr('data-v', '1');`);
    expect(out).toContain('querySelectorAll');
    expect(out).toContain('setAttribute');
    expect(out).not.toContain('jQuery');
    expect(out).not.toContain('\\$.attr');
  });

  test('transforms $(selector).append(html)', () => {
    const out = compile(`$('.box').append('<span>hi</span>');`);
    expect(out).toContain('querySelectorAll');
    expect(out).toContain('appendChild');
  });

  test('transforms $(selector).before(html)', () => {
    const out = compile(`$('.box').before('<p>hi</p>');`);
    expect(out).toContain('querySelectorAll');
    expect(out).toContain('insertBefore');
  });

  test('only transforms apis listed in options', () => {
    const code = `$('#x').attr('a','b');\n$('#y').append('<span/>');`;
    const out = compile(code, ['attr']);
    expect(out).toContain('setAttribute');
    expect(out).toContain('append'); // not compiled → left as-is
  });

  test('leaves unknown jQuery methods untouched', () => {
    const code = `$('#x').css('color', 'red');`;
    const out = compile(code);
    expect(out).toContain('.css(');
  });

  test('does not use innerHTML anywhere in output', () => {
    const code = `$('#x').append('<div class="a">text</div>');`;
    expect(compile(code)).not.toContain('innerHTML');
  });

  test('handles both $ and jQuery call syntax', () => {
    const outDollar = compile(`$('#x').attr('a','b');`);
    const outJquery = compile(`jQuery('#x').attr('a','b');`);
    expect(outDollar).toContain('setAttribute');
    expect(outJquery).toContain('setAttribute');
  });

  test('preserves unrelated code around jQuery calls', () => {
    const code = `var x = 1;\n$('#a').attr('k','v');\nvar y = 2;`;
    const out = compile(code);
    expect(out).toContain('var x = 1');
    expect(out).toContain('var y = 2');
    expect(out).toContain('setAttribute');
  });
});
