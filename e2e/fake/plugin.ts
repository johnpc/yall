import { text } from 'node:stream/consumers';
import type { Plugin } from 'vite';

const FAKES =
  /\/src\/features\/(events\/eventsApi|events\/repliesApi|events\/museApi|guests\/guestsApi|auth\/authApi|auth\/appleApi|activity\/pushApi)\.ts$/;

/** Swaps the two modules that talk to AWS for in-memory ones, and serves their data at /fake. */
export function fakeBackend(): Plugin {
  return {
    name: 'yall-fake-backend',
    enforce: 'pre',
    async resolveId(id, importer, options) {
      if (!importer || importer.includes('/e2e/')) return null;
      const found = await this.resolve(id, importer, { ...options, skipSelf: true });
      const match = found && FAKES.exec(found.id);
      return match
        ? this.resolve(`/e2e/fake/${match[1]?.split('/')[1]}.ts`, importer, { skipSelf: true })
        : null;
    },
    configureServer(vite) {
      vite.middlewares.use('/fake', async (request, response) => {
        const { world } = await vite.ssrLoadModule('/e2e/fake/instance.ts');
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify(world.answer(JSON.parse(await text(request)))));
      });
    },
  };
}
