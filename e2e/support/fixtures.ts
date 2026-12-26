import { test as base } from 'playwright-bdd';

/** What one scenario's steps share. */
interface World {
  slug: string;
  /** Claude's token, once a host has connected it. */
  claude: string;
  /** What the muse's menus said before each pick. */
  notices: string;
  /** The host's id in the fake backend: their email. */
  owner: string;
  /** Status codes from hammering an endpoint. */
  tries: number[];
  /** The slug of the event the next one was made from. */
  first: string;
  /** Where the texting shortcut comes back to. */
  back: string;
  cancel: () => Promise<void>;
}

export const test = base.extend<{ world: World }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires the destructured argument
  world: async ({}, provide) =>
    provide({
      slug: '',
      claude: '',
      notices: '',
      owner: '',
      tries: [],
      first: '',
      back: '',
      cancel: async () => undefined,
    }),
});
