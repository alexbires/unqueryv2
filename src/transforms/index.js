'use strict';

const attr = require('./attr');
const append = require('./append');
const before = require('./before');

/**
 * All built-in transforms, keyed by jQuery method name.
 * Add new transforms here to make them available to the compiler.
 *
 * @type {Object.<string, { name: string, transform: Function }>}
 */
const ALL_TRANSFORMS = {
  [attr.name]: attr,
  [append.name]: append,
  [before.name]: before,
};

/** Default set of jQuery APIs compiled when none are specified on the CLI. */
const DEFAULT_APIS = ['attr', 'append', 'before'];

/**
 * Return a subset of transforms matching the requested API names.
 * Unknown names are silently ignored.
 *
 * @param {string[]} apiNames - jQuery method names to include
 * @returns {Object.<string, { name: string, transform: Function }>}
 */
function getTransforms(apiNames) {
  return Object.fromEntries(
    apiNames
      .filter((n) => ALL_TRANSFORMS[n])
      .map((n) => [n, ALL_TRANSFORMS[n]])
  );
}

module.exports = { ALL_TRANSFORMS, DEFAULT_APIS, getTransforms };
