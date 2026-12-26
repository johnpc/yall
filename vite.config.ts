import { getRequestListener } from '@hono/node-server';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { fakeBackend } from './e2e/fake/plugin.ts';
import { guestScript } from './vite.guest.ts';

/** E2E_FAKE=1 runs the whole app on an in-memory backend, with no AWS. */
const FAKE = Boolean(process.env.E2E_FAKE);
const STORE = FAKE ? '/e2e/fake/instance.ts' : '/server/liveStore.ts';
const SERVER_PATHS = /^\/((e|og|b|api|oauth|\.well-known)\/|mcp$)/;

/** Runs the invite server inside the dev server, on the same origin as in production. */
const inviteServer = (): Plugin => ({
  name: 'yall-invite-server',
  configureServer(vite) {
    vite.middlewares.use(async (request, response, next) => {
      if (!SERVER_PATHS.test(request.url ?? '')) return next();
      const { createApp } = await vite.ssrLoadModule('/server/app.ts');
      const { liveStore, liveBanners, liveMcp } = await vite.ssrLoadModule(STORE);
      const app = createApp({ store: liveStore(), banners: liveBanners(), mcp: liveMcp() });
      await getRequestListener(app.fetch)(request, response);
    });
  },
});

/** Ionic doesn't mark its modules side-effect free, so unused components and icons would all ship. */
const PURE_MODULES = /node_modules\/(@ionic\/(core\/components|react)|ionicons\/icons)\//;

export default defineConfig({
  build: {
    rolldownOptions: {
      treeshake: { moduleSideEffects: (id) => !PURE_MODULES.test(id) || id.endsWith('.css') },
    },
  },
  plugins: [...(FAKE ? [fakeBackend()] : []), react(), guestScript(), inviteServer()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    testTimeout: 15_000,
    env: { TZ: 'America/Detroit' },
    include: ['{src,shared,server,guest,amplify}/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'istanbul',
      reporter: ['text', 'json', 'json-summary'],
      include: [
        '{src,shared,server,guest,amplify/auth,amplify/functions/apple-links}/**/*.{ts,tsx}',
      ],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/*.d.ts',
        '**/setupTests.ts',
        '**/testing/**',
        '**/main.{ts,tsx}',
        '**/liveStore.ts',
        '**/resource.ts',
      ],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
});
