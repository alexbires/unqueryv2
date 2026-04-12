# unquery

Compile jQuery to vanilla JavaScript. Pass a file or directory and get back equivalent code that uses only browser-native DOM APIs — no jQuery dependency required.

## Installation

```bash
npm install
npm link   # optional: makes `unquery` available globally
```

## Usage

```
unquery <input> [options]
```

### Arguments

| Argument | Description |
|----------|-------------|
| `<input>` | Path to a `.js` file or a directory of `.js` files |

### Options

| Flag | Default | Description |
|------|---------|-------------|
| `-o, --output <path>` | *(overwrite input)* | Output file or directory. If omitted, the input file(s) are overwritten in place. |
| `--apis <apis>` | `attr,append,before` | Comma-separated list of jQuery APIs to compile. Calls to any API not in this list are left unchanged. |
| `--dry-run` | — | Print compiled output to stdout without writing any files. |
| `-V, --version` | — | Print the version number. |
| `-h, --help` | — | Print help. |

## Examples

**Compile a single file in place:**
```bash
unquery src/app.js
```

**Compile to a separate output file:**
```bash
unquery src/app.js -o dist/app.js
```

**Compile an entire directory to a dist folder:**
```bash
unquery src/ -o dist/
```

**Only compile `attr` calls, leave `append` and `before` untouched:**
```bash
unquery src/app.js --apis attr
```

**Compile multiple specific APIs:**
```bash
unquery src/app.js --apis attr,append
```

**Preview compiled output without writing files:**
```bash
unquery src/app.js --dry-run
```

## Supported jQuery APIs

| jQuery | Compiled to |
|--------|-------------|
| `$(sel).attr(name)` | `document.querySelector(sel).getAttribute(name)` |
| `$(sel).attr(name, value)` | `document.querySelectorAll(sel).forEach(_el => _el.setAttribute(name, value))` |
| `$(sel).append('<tag>…</tag>')` | `querySelectorAll` + `forEach` + `createElement` / `setAttribute` / `appendChild` |
| `$(sel).append(node)` | `querySelectorAll` + `forEach` + `appendChild(node)` |
| `$(sel).before('<tag>…</tag>')` | `querySelectorAll` + `forEach` + `createElement` / `setAttribute` / `parentNode.insertBefore` |
| `$(sel).before(node)` | `querySelectorAll` + `forEach` + `parentNode.insertBefore(node, _el)` |

HTML string arguments are parsed into `createElement` / `setAttribute` / `createTextNode` calls — `innerHTML` is never emitted.

## Adding new jQuery APIs

1. Create `src/transforms/<method>.js` exporting `{ name, transform }`.
2. Register it in [src/transforms/index.js](src/transforms/index.js).

The `transform` function receives `{ selector, args }` (Babel AST nodes) and returns either a single expression node (for inline/getter use) or an array of statement nodes.

## Running tests

```bash
npm test
```

Unit tests cover each transform and core module. Integration tests run both the original jQuery code and the compiled vanilla JS in JSDOM and assert identical DOM output.
