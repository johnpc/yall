import { defineConfig } from 'vite';
import { guestScript } from './vite.guest.ts';

/** The Node server for Amplify Hosting: one file, plus the native image renderer beside it. */
export default defineConfig({
  plugins: [guestScript()],
  publicDir: false,
  ssr: { noExternal: true, external: ['@resvg/resvg-js'] },
  build: { ssr: 'server/main.ts', outDir: 'build-server', emptyOutDir: true, target: 'node22' },
});
