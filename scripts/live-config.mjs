#!/usr/bin/env node
/**
 * Writes amplify_outputs.json from the live site, for the iOS build.
 *
 * The app's list of backend functions and fields comes from this file, so an old copy breaks new
 * features with no error at build time. Waits until the site runs the commit being built (its
 * deploy races the iOS one), and fails if it never does.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const SOURCE = 'https://yall.jpc.io/app-config.json';
const MINUTES = 25;
const PAUSE_MS = 15_000;

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const building = git('rev-parse', 'HEAD');
/** The tip of main counts too: another merge can go live while this one waits. */
const wanted = () => [building, git('ls-remote', 'origin', 'refs/heads/main').split('\t')[0]];

const deadline = Date.now() + MINUTES * 60_000;
while (Date.now() < deadline) {
  const response = await fetch(`${SOURCE}?at=${Date.now()}`).catch(() => null);
  const live = response?.ok ? await response.json().catch(() => null) : null;
  if (live && wanted().includes(live.commit)) {
    writeFileSync('amplify_outputs.json', JSON.stringify(live.outputs, null, 2));
    console.log(`✓ backend config from the live site at ${live.commit.slice(0, 7)}`);
    process.exit(0);
  }
  console.log(
    `The site is at ${live?.commit?.slice(0, 7) ?? 'an unknown commit'}, waiting for ${building.slice(0, 7)}…`,
  );
  await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
}
console.error(
  `✖ ${SOURCE} never reached ${building} in ${MINUTES} minutes. Did the hosted deploy fail?`,
);
process.exit(1);
