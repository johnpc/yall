#!/usr/bin/env node
/**
 * Deterministic Halstead-difficulty gate for TypeScript.
 *
 *   D = (n1 / 2) * (N2 / n2)
 *   n1 = distinct operators, n2 = distinct operands, N2 = total operands,
 *   computed per function body from a lexer-level token stream.
 *
 * High D = dense expressions readers must mentally juggle. Complements the
 * line-limit (length) and CRAP (branchiness × coverage) gates. Fails if ANY
 * function exceeds MAX_DIFFICULTY. Test files are exempt (fixtures repeat).
 *
 * Function detection is brace-based and covers `function` declarations and
 * expressions, class/object methods, and arrow functions with a `{` body.
 * Expression-bodied arrows are a single expression and stay short by nature.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const MAX_DIFFICULTY = 20;
const ROOTS = ['src', 'shared', 'server', 'guest'];
const SKIP_DIRS = new Set(['node_modules', '.amplify', 'dist', 'fixtures']);

const KEYWORD_OPERATORS = new Set([
  'if',
  'else',
  'switch',
  'case',
  'default',
  'for',
  'while',
  'do',
  'return',
  'throw',
  'try',
  'catch',
  'finally',
  'await',
  'async',
  'yield',
  'break',
  'continue',
  'in',
  'of',
  'instanceof',
  'typeof',
  'new',
  'delete',
  'void',
  'as',
  'satisfies',
  'null',
  'undefined',
]);
const DECL_KEYWORDS = new Set([
  'function',
  'const',
  'let',
  'var',
  'class',
  'interface',
  'type',
  'enum',
  'import',
  'export',
  'from',
  'extends',
  'implements',
  'public',
  'private',
  'protected',
  'static',
  'readonly',
  'this',
  'super',
  'get',
  'set',
  'declare',
  'abstract',
  'keyof',
  'infer',
]);
const TOKEN_RE =
  /`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d[\d_]*(?:\.\d+)?n?\b|\b\w+\b|=>|\?\.|\.\.\.|&&=|\|\|=|\?\?=|\*\*=|&&|\|\||\?\?|===|!==|==|!=|<=|>=|\+\+|--|\+=|-=|\*=|\/=|\*\*|<<|>>|[-+*/%<>=!&|^~?:.]/g;
const SYMBOL_OPERATOR_RE =
  /^(?:=>|\?\.|\.\.\.|&&=|\|\|=|\?\?=|\*\*=|&&|\|\||\?\?|===|!==|==|!=|<=|>=|\+\+|--|\+=|-=|\*=|\/=|\*\*|<<|>>|[-+*/%<>=!&|^~?:.])$/;
// A function "head" immediately followed by its opening brace.
const HEAD_RE =
  /(?:\bfunction\s*\*?\s*(\w*)\s*(?:<[^>]*>)?\s*\([^)]*\)[^{;]*\{)|(?:\b(\w+)\s*(?:<[^>]*>)?\s*\([^()]*(?:\([^()]*\)[^()]*)*\)\s*(?::\s*[^{;=]+?)?\s*\{)|(?:=>\s*\{)/g;

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/** Yield { name, line, body } for every brace-bodied function in `text`. */
function* functionBodies(text) {
  for (const m of text.matchAll(HEAD_RE)) {
    const name = m[1] || m[2] || '(arrow)';
    if (m[2] && new Set(['if', 'for', 'while', 'switch', 'catch', 'with']).has(m[2])) continue;
    const open = m.index + m[0].length - 1;
    let depth = 0;
    let end = open;
    for (let i = open; i < text.length; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}' && --depth === 0) {
        end = i;
        break;
      }
    }
    const line = text.slice(0, m.index).split('\n').length;
    yield { name, line, body: text.slice(open, end + 1) };
  }
}

function difficulty(body) {
  const operators = new Map();
  const operands = new Map();
  for (const tok of body.match(TOKEN_RE) ?? []) {
    if (DECL_KEYWORDS.has(tok)) continue;
    const bucket =
      KEYWORD_OPERATORS.has(tok) || SYMBOL_OPERATOR_RE.test(tok) ? operators : operands;
    bucket.set(tok, (bucket.get(tok) ?? 0) + 1);
  }
  const n1 = operators.size;
  const n2 = operands.size;
  const N2 = [...operands.values()].reduce((a, b) => a + b, 0);
  return n2 === 0 ? 0 : (n1 / 2) * (N2 / n2);
}

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* sourceFiles(full);
    else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) && !entry.endsWith('.d.ts'))
      yield full;
  }
}

const results = [];
for (const root of ROOTS) {
  if (!existsSync(root)) continue;
  for (const file of sourceFiles(root)) {
    const text = stripComments(readFileSync(file, 'utf8'));
    for (const fn of functionBodies(text)) {
      results.push({ file: relative(process.cwd(), file), ...fn, d: difficulty(fn.body) });
    }
  }
}
results.sort((a, b) => b.d - a.d);
console.log(`\nHalstead difficulty (threshold D ${MAX_DIFFICULTY}) — top 5:`);
for (const r of results.slice(0, 5))
  console.log(`  D=${r.d.toFixed(1).padStart(5)}  ${r.file}:${r.line} ${r.name}`);

const failures = results.filter((r) => r.d > MAX_DIFFICULTY);
if (failures.length) {
  console.error(`\n✖ ${failures.length} function(s) exceed Halstead difficulty ${MAX_DIFFICULTY}:`);
  for (const r of failures) console.error(`    ${r.file}:${r.line} ${r.name}  D=${r.d.toFixed(1)}`);
  console.error('\n  Dense expressions: name intermediate values or extract sub-expressions.\n');
  process.exit(1);
}
console.log(
  `\n✓ All ${results.length} functions are within Halstead difficulty ${MAX_DIFFICULTY}.\n`,
);
