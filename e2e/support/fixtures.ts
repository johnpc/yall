import { test as base } from 'playwright-bdd';

/** What one scenario's steps share. */
interface World {
  slug: string;
  /** Claude's token, once a host has connected it. */
  claude: string;
  /** The host's id in the fake backend: their email. */
  owner: string;
  cancel: () => Promise<void>;
}

export const test = base.extend<{ world: World }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires the destructured argument
  world: async ({}, provide) =>
    provide({ slug: '', claude: '', owner: '', cancel: async () => undefined }),
});
