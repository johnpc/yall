import { getRequestListener } from '@hono/node-server';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { guestScript } from './vite.guest';

const SERVER_PATHS = /^\/(e|og|api|\.well-known)\//;

/** Runs the invite server inside the dev server, on the same origin as in production. */
const inviteServer = (): Plugin => ({
  name: 'yall-invite-server',
  configureServer(vite) {
    vite.middlewares.use(async (request, response, next) => {
      if (!SERVER_PATHS.test(request.url ?? '')) return next();
      const { createApp } = await vite.ssrLoadModule('/server/app.ts');
      const { createInviteStore } = await vite.ssrLoadModule('/server/inviteStore.ts');
      await getRequestListener(createApp({ store: createInviteStore() }).fetch)(request, response);
    });
  },
});

const fromEnv = (name: string) => JSON.stringify(process.env[name] ?? '');

/** Ionic doesn't mark its modules side-effect free, so unused components and icons would all ship. */
const PURE_MODULES = /node_modules\/(@ionic\/(core\/components|react)|ionicons\/icons)\//;

export default defineConfig({
  build: {
    rolldownOptions: {
      treeshake: { moduleSideEffects: (id) => !PURE_MODULES.test(id) || id.endsWith('.css') },
    },
  },
  plugins: [react(), guestScript(), inviteServer()],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': fromEnv('AMPLIFY_BACKEND_URL'),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': fromEnv('AMPLIFY_BACKEND_PUBLISHABLE_KEY'),
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    testTimeout: 15_000,
    env: { TZ: 'America/Detroit' },
    include: ['{src,shared,server,guest}/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'json-summary'],
      include: ['{src,shared,server,guest}/**/*.{ts,tsx}'],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
        '**/setupTests.ts',
        '**/testing/**',
        '**/main.{ts,tsx}',
      ],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
