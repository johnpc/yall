import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import shell from '../dist/index.html?raw';
import { createApp } from './app';
import { liveBanners, liveMcp, liveStore } from './liveStore';

// The packaging step writes the environment the server needs beside it (scripts/package-hosting.mjs);
// a local run has the shell's.
const envFile = fileURLToPath(new URL('server.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const app = createApp({
  store: liveStore(),
  banners: liveBanners(),
  appStoreId: process.env.APPLE_APP_STORE_ID,
  mcp: liveMcp(),
  shell,
});

// Amplify Hosting sends traffic to port 3000.
serve({ fetch: app.fetch, port: 3000 });
