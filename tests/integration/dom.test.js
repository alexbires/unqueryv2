'use strict';

const { JSDOM } = require('jsdom');
const vm = require('vm');
const fs = require('fs');
const { compileCode } = require('../../src/compiler');

/** jQuery source loaded once for the test suite. */
const jquerySource = fs.readFileSync(
  require.resolve('jquery/dist/jquery.min.js'),
  'utf-8'
);

/** Base HTML used by all DOM tests. */
const BASE_HTML =
  '<!DOCTYPE html><html><body><div id="target" class="original"></div></body></html>';

/**
 * Run JavaScript code in an isolated JSDOM context.
 *
 * @param {string} html - Initial HTML for the document
 * @param {string} code - JS code to execute
 * @param {Object} [extraGlobals] - Additional globals to expose in the context
 * @returns {JSDOM} The DOM instance after code execution
 */
function runInDom(html, code, extraGlobals = {}) {
  const dom = new JSDOM(html);
  const { window } = dom;
  const context = vm.createContext({
    document: window.document,
    window,
    ...extraGlobals,
  });
  vm.runInContext(code, context);
  return dom;
}

/**
 * Run jQuery code in a JSDOM context that has jQuery loaded.
 * jQuery attaches to `window.$`; we expose it as a top-level global so that
 * shorthand `$()` calls work inside the vm context.
 *
 * @param {string} html - Initial HTML
 * @param {string} jqCode - jQuery-using JS code
 * @returns {JSDOM} The DOM instance after execution
 */
function runWithJquery(html, jqCode) {
  const dom = new JSDOM(html);
  const { window } = dom;
  const context = vm.createContext({ document: window.document, window });
  vm.runInContext(jquerySource, context);
  // Expose window.$ / window.jQuery as context-level globals
  context.$ = context.window.$;
  context.jQuery = context.window.jQuery;
  vm.runInContext(jqCode, context);
  return dom;
}

describe('Integration: DOM equivalence', () => {
  describe('attr', () => {
    test('setter produces the same attribute value as jQuery', () => {
      const jqCode = `$('#target').attr('data-value', 'hello');`;
      const vanillaCode = compileCode(jqCode);

      const jqDom = runWithJquery(BASE_HTML, jqCode);
      const vanillaDom = runInDom(BASE_HTML, vanillaCode);

      expect(
        vanillaDom.window.document.getElementById('target').getAttribute('data-value')
      ).toBe(
        jqDom.window.document.getElementById('target').getAttribute('data-value')
      );
    });

    test('setter on a class selector updates all matching elements', () => {
      const html =
        '<!DOCTYPE html><html><body><div class="item"></div><div class="item"></div></body></html>';
      const jqCode = `$('.item').attr('data-done', 'true');`;
      const vanillaCode = compileCode(jqCode);

      const jqDom = runWithJquery(html, jqCode);
      const vanillaDom = runInDom(html, vanillaCode);

      const jqItems = Array.from(jqDom.window.document.querySelectorAll('.item'));
      const vanillaItems = Array.from(
        vanillaDom.window.document.querySelectorAll('.item')
      );

      jqItems.forEach((el, i) => {
        expect(vanillaItems[i].getAttribute('data-done')).toBe(
          el.getAttribute('data-done')
        );
      });
    });
  });

  describe('append', () => {
    test('produces equivalent child element structure', () => {
      const jqCode = `$('#target').append('<span class="child">hello</span>');`;
      const vanillaCode = compileCode(jqCode);

      const jqDom = runWithJquery(BASE_HTML, jqCode);
      const vanillaDom = runInDom(BASE_HTML, vanillaCode);

      const jqChild = jqDom.window.document.querySelector('#target .child');
      const vanillaChild = vanillaDom.window.document.querySelector('#target .child');

      expect(vanillaChild).not.toBeNull();
      expect(vanillaChild.tagName).toBe(jqChild.tagName);
      expect(vanillaChild.getAttribute('class')).toBe(jqChild.getAttribute('class'));
      expect(vanillaChild.textContent).toBe(jqChild.textContent);
    });

    test('appended element is a child of the target', () => {
      const jqCode = `$('#target').append('<em>note</em>');`;
      const vanillaCode = compileCode(jqCode);

      const vanillaDom = runInDom(BASE_HTML, vanillaCode);
      const target = vanillaDom.window.document.getElementById('target');
      expect(target.children).toHaveLength(1);
      expect(target.firstElementChild.tagName.toLowerCase()).toBe('em');
    });

    test('sets attributes correctly without innerHTML', () => {
      const jqCode = `$('#target').append('<a href="https://example.com" target="_blank">link</a>');`;
      const vanillaCode = compileCode(jqCode);

      expect(vanillaCode).not.toContain('innerHTML');

      const jqDom = runWithJquery(BASE_HTML, jqCode);
      const vanillaDom = runInDom(BASE_HTML, vanillaCode);

      const jqLink = jqDom.window.document.querySelector('#target a');
      const vanillaLink = vanillaDom.window.document.querySelector('#target a');

      expect(vanillaLink.getAttribute('href')).toBe(jqLink.getAttribute('href'));
      expect(vanillaLink.getAttribute('target')).toBe(jqLink.getAttribute('target'));
    });
  });

  describe('before', () => {
    test('inserts sibling before target at the correct position', () => {
      const jqCode = `$('#target').before('<p class="sibling">world</p>');`;
      const vanillaCode = compileCode(jqCode);

      const jqDom = runWithJquery(BASE_HTML, jqCode);
      const vanillaDom = runInDom(BASE_HTML, vanillaCode);

      const jqSibling = jqDom.window.document.querySelector('.sibling');
      const vanillaSibling = vanillaDom.window.document.querySelector('.sibling');

      expect(vanillaSibling).not.toBeNull();
      expect(vanillaSibling.tagName).toBe(jqSibling.tagName);
      expect(vanillaSibling.textContent).toBe(jqSibling.textContent);
    });

    test('inserted element appears before #target in the DOM', () => {
      const jqCode = `$('#target').before('<p class="before-el">inserted</p>');`;
      const vanillaCode = compileCode(jqCode);

      const vanillaDom = runInDom(BASE_HTML, vanillaCode);
      const body = vanillaDom.window.document.body;
      const children = Array.from(body.children);
      const siblingIdx = children.findIndex((el) => el.classList.contains('before-el'));
      const targetIdx = children.findIndex((el) => el.id === 'target');

      expect(siblingIdx).toBeGreaterThanOrEqual(0);
      expect(siblingIdx).toBeLessThan(targetIdx);
    });

    test('sets attributes correctly without innerHTML', () => {
      const jqCode = `$('#target').before('<div class="pre" data-role="notice">msg</div>');`;
      const vanillaCode = compileCode(jqCode);

      expect(vanillaCode).not.toContain('innerHTML');

      const jqDom = runWithJquery(BASE_HTML, jqCode);
      const vanillaDom = runInDom(BASE_HTML, vanillaCode);

      const jqEl = jqDom.window.document.querySelector('.pre');
      const vanillaEl = vanillaDom.window.document.querySelector('.pre');

      expect(vanillaEl.getAttribute('data-role')).toBe(jqEl.getAttribute('data-role'));
      expect(vanillaEl.textContent).toBe(jqEl.textContent);
    });
  });
});
