import { defineConfig } from 'vite';
import { guestScript } from './vite.guest';

/** The Node server Amplify runs for /e, /og, /api and /.well-known. */
export default defineConfig({
  plugins: [guestScript()],
  publicDir: false,
  build: { ssr: 'server/main.ts', outDir: 'build-server', emptyOutDir: true, target: 'node24' },
});
