import { createWorld } from './world';

/** The one world the dev server's invite pages and `/fake` share. */
export const world = createWorld();
export const liveStore = () => world.store;
