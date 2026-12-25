import { test as base } from 'playwright-bdd';

/** What one scenario's steps share. */
interface World {
  slug: string;
  cancel: () => Promise<void>;
}

export const test = base.extend<{ world: World }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires the destructured argument
  world: async ({}, provide) => provide({ slug: '', cancel: async () => undefined }),
});
