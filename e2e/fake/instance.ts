import { fakeBanners } from './banners';
import { createWorld } from './world';

type World = ReturnType<typeof createWorld>;
const holder = globalThis as typeof globalThis & { yallWorld?: World };

/**
 * The one world the dev server's invite pages and `/fake` share. It lives on the process, not in
 * Vite's module graph: the dependency optimizer invalidates that graph on the first page load, and a
 * re-run of this module would start the world over, losing anything seeded before the first visit.
 */
export const world: World = (holder.yallWorld ??= createWorld());
export const liveStore = () => world.store;
export const liveMcp = () => world.mcp;
export const liveBanners = () => fakeBanners;
