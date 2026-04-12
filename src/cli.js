#!/usr/bin/env node
'use strict';

const { program } = require('commander');
const path = require('path');
const fs = require('fs');
const { compileCode, compileFile, compileDirectory } = require('./compiler');
const { DEFAULT_APIS } = require('./transforms');
const { readFile } = require('./parser');
const { version } = require('../package.json');

program
  .name('unquery')
  .description('Compile jQuery to vanilla JavaScript')
  .version(version)
  .argument('<input>', 'Input file or directory')
  .option('-o, --output <path>', 'Output file or directory (default: overwrite input)')
  .option(
    '--apis <apis>',
    `Comma-separated jQuery APIs to compile (default: "${DEFAULT_APIS.join(',')}")`,
    DEFAULT_APIS.join(',')
  )
  .option('--dry-run', 'Print compiled output to stdout without writing files')
  .action(async (input, options) => {
    const apis = options.apis.split(',').map((s) => s.trim());
    const compilerOptions = { apis };
    const resolvedInput = path.resolve(input);

    let stat;
    try {
      stat = fs.statSync(resolvedInput);
    } catch {
      console.error(`Error: "${resolvedInput}" does not exist.`);
      process.exit(1);
    }

    if (options.dryRun) {
      await dryRun(resolvedInput, stat, compilerOptions);
      return;
    }

    if (stat.isDirectory()) {
      await compileDirectory(resolvedInput, options.output, compilerOptions);
      console.log(`Compiled directory: ${resolvedInput}`);
    } else {
      compileFile(resolvedInput, options.output, compilerOptions);
      console.log(`Compiled: ${resolvedInput}`);
    }
  });

/**
 * Print compiled output to stdout for each matching file without writing to disk.
 *
 * @param {string} resolvedInput - Resolved input path
 * @param {fs.Stats} stat - Stat result for resolvedInput
 * @param {{ apis: string[] }} compilerOptions
 */
async function dryRun(resolvedInput, stat, compilerOptions) {
  if (stat.isDirectory()) {
    const fg = require('fast-glob');
    const files = await fg('**/*.js', { cwd: resolvedInput, absolute: true });
    for (const file of files) {
      console.log(`\n// --- ${file} ---`);
      console.log(compileCode(readFile(file), compilerOptions));
    }
  } else {
    console.log(compileCode(readFile(resolvedInput), compilerOptions));
  }
}

program.parse();
