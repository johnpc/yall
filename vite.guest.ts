import { fileURLToPath } from 'node:url';
import { build, type Plugin } from 'vite';

const ID = 'virtual:guest-script';
const entry = fileURLToPath(new URL('./guest/main.ts', import.meta.url));

/** Compiles `guest/` to one string the server inlines, so an invite is a single request. */
export function guestScript(): Plugin {
  return {
    name: 'yall-guest-script',
    resolveId: (id) => (id === ID ? `\0${ID}` : null),
    async load(id) {
      if (id !== `\0${ID}`) return null;
      const result = await build({
        configFile: false,
        logLevel: 'silent',
        build: {
          write: false,
          target: 'es2022',
          modulePreload: false,
          copyPublicDir: false,
          rollupOptions: { input: entry },
        },
      });
      const [bundle] = Array.isArray(result) ? result : [result];
      const chunk = bundle && 'output' in bundle ? bundle.output[0] : null;
      if (chunk?.type !== 'chunk') throw new Error('The guest script did not build');
      this.addWatchFile(entry);
      // `</script` inside the inlined code would end the element early.
      return `export default ${JSON.stringify(chunk.code.trim().replaceAll('</script', '<\\/script'))}`;
    },
  };
}
