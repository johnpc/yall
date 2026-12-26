#!/usr/bin/env node
/**
 * What each chunk of the host app is made of, by package, from the source maps of a build.
 * Attributes minified bytes through the mappings, so tree-shaken modules count only what shipped.
 *
 *   npx vite build --sourcemap && node scripts/bundle-report.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'dist/assets';
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decodes one segment of base64 VLQ numbers. */
function vlq(text) {
  const out = [];
  let shift = 0;
  let value = 0;
  for (const char of text) {
    const digit = B64.indexOf(char);
    value |= (digit & 31) << shift;
    shift += 5;
    if (!(digit & 32)) {
      out.push(value & 1 ? -(value >>> 1) : value >>> 1);
      value = 0;
      shift = 0;
    }
  }
  return out;
}

const packageOf = (source) => /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(source)?.[1] ?? 'app';

/** Bytes of generated code per package, for one chunk. */
function attribute(map, code) {
  const lines = code.split('\n');
  const bytes = new Map();
  let source = 0;
  map.mappings.split(';').forEach((line, lineNo) => {
    let column = 0;
    const segments = [];
    for (const segment of line.split(',')) {
      if (!segment) continue;
      const fields = vlq(segment);
      column += fields[0];
      if (fields.length > 1) source += fields[1];
      segments.push([column, source]);
    }
    const length = lines[lineNo]?.length ?? 0;
    segments.forEach(([start, src], index) => {
      const end = segments[index + 1]?.[0] ?? length;
      const name = packageOf(map.sources[src] ?? '');
      bytes.set(name, (bytes.get(name) ?? 0) + Math.max(0, end - start));
    });
  });
  return bytes;
}

const kb = (n) => `${(n / 1024).toFixed(0).padStart(5)} kB`;
for (const file of readdirSync(DIR)
  .filter((name) => name.endsWith('.js.map'))
  .sort()) {
  const map = JSON.parse(readFileSync(`${DIR}/${file}`, 'utf8'));
  const code = readFileSync(`${DIR}/${file.slice(0, -4)}`, 'utf8');
  const bytes = [...attribute(map, code)].sort((a, b) => b[1] - a[1]);
  const total = bytes.reduce((sum, [, size]) => sum + size, 0);
  if (total < 20 * 1024) continue;
  console.log(`\n${file.slice(0, -4)}  ${kb(total)}`);
  for (const [name, size] of bytes.slice(0, 8)) console.log(`  ${kb(size)}  ${name}`);
}
