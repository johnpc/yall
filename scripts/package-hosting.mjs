#!/usr/bin/env node
/**
 * Lays the build out as Amplify Hosting's deployment specification:
 *   .amplify-hosting/static            the host app's files, served from the CDN
 *   .amplify-hosting/compute/default   the Node server
 *   .amplify-hosting/deploy-manifest.json
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = '.amplify-hosting';
const COMPUTE = `${OUT}/compute/default`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${COMPUTE}/node_modules/@resvg`, { recursive: true });
cpSync('dist', `${OUT}/static`, { recursive: true });
// The server owns every page address, so a static index.html must not shadow it.
rmSync(`${OUT}/static/index.html`);
cpSync('build-server', COMPUTE, { recursive: true });
for (const name of readdirSync('node_modules/@resvg')) {
  cpSync(`node_modules/@resvg/${name}`, `${COMPUTE}/node_modules/@resvg/${name}`, {
    recursive: true,
  });
}
writeFileSync(`${COMPUTE}/package.json`, JSON.stringify({ type: 'module' }));

// Amplify Hosting hands environment variables to the build, not to the running server, so the
// ones it reads travel beside it. Without the store ID the invite page has no App Clip banner.
const SERVER_ENV = ['APPLE_APP_STORE_ID'];
const serverEnv = SERVER_ENV.filter((name) => process.env[name]);
writeFileSync(
  `${COMPUTE}/server.env`,
  serverEnv.map((name) => `${name}=${process.env[name]}\n`).join(''),
);
if (serverEnv.length < SERVER_ENV.length)
  console.warn(`! unset: ${SERVER_ENV.filter((n) => !process.env[n]).join(', ')}`);

// For the iOS build (scripts/live-config.mjs). Everything here already ships in the web bundle;
// `custom` (tables, roles) is the server's own business and stays out.
const { custom: _server, ...outputs } = JSON.parse(readFileSync('amplify_outputs.json', 'utf8'));
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
writeFileSync(`${OUT}/static/app-config.json`, JSON.stringify({ commit, outputs }));

const server = { kind: 'Compute', src: 'default' };
const paths = ['/e/*', '/og/*', '/b/*', '/api/*', '/mcp', '/oauth/*', '/.well-known/*'];
writeFileSync(
  `${OUT}/deploy-manifest.json`,
  JSON.stringify(
    {
      version: 1,
      framework: { name: 'hono', version: '5.0.0' },
      routes: [
        ...paths.map((path) => ({ path, target: server })),
        { path: '/app-config.json', target: { kind: 'Static', cacheControl: 'no-store' } },
        // Hashed names, so a browser can keep them for good.
        {
          path: '/assets/*',
          target: { kind: 'Static', cacheControl: 'public, max-age=31536000, immutable' },
        },
        {
          path: '/fonts/*',
          target: { kind: 'Static', cacheControl: 'public, max-age=31536000, immutable' },
        },
        {
          path: '/*.*',
          target: { kind: 'Static', cacheControl: 'public, max-age=3600' },
          fallback: server,
        },
        { path: '/*', target: server },
      ],
      computeResources: [{ name: 'default', runtime: 'nodejs22.x', entrypoint: 'main.js' }],
    },
    null,
    2,
  ),
);
console.log(`✓ packaged ${OUT}`);
