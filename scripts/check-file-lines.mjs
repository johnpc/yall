#!/usr/bin/env node
/**
 * File-length discipline: every source file (.ts and .tsx) must stay short
 * and single-purpose. Anything over MAX_LINES is a signal to extract logic
 * into a smaller, tested helper or split the file. Fails the build if any
 * source file is too long. Test files are exempt.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// Logic stays at 100. Components get 120: JSX is tall, and splitting markup by line count
// made components that exist only to be short.
const MAX_LINES = { '.ts': 100, '.tsx': 120 };
const limitOf = (file) => (file.endsWith('.tsx') ? MAX_LINES['.tsx'] : MAX_LINES['.ts']);
// Every source tree we author — app code AND Amplify backend LOGIC (the seed
// runner + helpers included). Only pure fixture DATA is exempt, since it's
// readable records, not shipped logic.
const ROOTS = ['src', 'shared', 'server', 'guest', 'amplify'].map((d) => join(process.cwd(), d));
const SKIP_DIRS = new Set(['node_modules', '.amplify', 'dist', 'build']);
// Exempt DECLARATIVE definitions only — Amplify resource/backend config and
// fixture data. Backend LOGIC (the seed runner + helpers, future Lambda
// functions, resolvers) is NOT exempt and must obey the limit.
//   - any subtree listed in EXCLUDE_DIRS
//   - Amplify config files: amplify/backend.ts and any amplify/**/resource.ts
// Fixture DATA trees: seed fixtures + generated game templates (e.g. the
// reconciled world-countries map answer set) are records, not logic.
const EXCLUDE_DIRS = ['amplify/seed/fixtures'];
// Pure DATA files (records, not logic) — same category as the fixture trees.
const EXCLUDE_FILES = [];
const isExcluded = (rel) =>
  EXCLUDE_DIRS.some((p) => rel === p || rel.startsWith(`${p}/`)) ||
  EXCLUDE_FILES.includes(rel) ||
  rel === 'amplify/backend.ts' ||
  /^amplify\/.*resource\.ts$/.test(rel);

/** @returns {string[]} */
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const rel = relative(process.cwd(), full).split('\\').join('/');
    if (isExcluded(rel)) continue;
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (
      (entry.endsWith('.ts') || entry.endsWith('.tsx')) &&
      !entry.endsWith('.test.ts') &&
      !entry.endsWith('.test.tsx') &&
      !entry.endsWith('.d.ts')
    ) {
      out.push(full);
    }
  }
  return out;
}

const offenders = [];
for (const root of ROOTS) {
  if (!existsSync(root)) continue;
  for (const file of walk(root)) {
    const lines = readFileSync(file, 'utf8').split('\n').length;
    if (lines > limitOf(file))
      offenders.push({ file: relative(process.cwd(), file), lines, limit: limitOf(file) });
  }
}

if (offenders.length > 0) {
  console.error('\n✖ Source files over their line limit:');
  for (const o of offenders) console.error(`    ${o.file} — ${o.lines} lines (limit ${o.limit})`);
  console.error(
    `\n  This limit reduces complexity, not line count. Don't game it by deleting\n` +
      `  comments or blank lines — extract a function to genuinely simplify the file.\n`,
  );
  process.exit(1);
}

console.log(
  `✓ All source files are within ${MAX_LINES['.ts']} lines (${MAX_LINES['.tsx']} for components).`,
);
