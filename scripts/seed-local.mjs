#!/usr/bin/env node
/**
 * Fills the LOCAL stack with a demo host, one event per theme and a few replies.
 * Refuses any backend that isn't on localhost.
 *
 *   npm run seed   (while `npm run local` is up)
 */
import { existsSync, readFileSync } from 'node:fs';
import { createClient } from '@aws-amplifygen3/backend-client-js';

const recorded = existsSync('amplify.local.json')
  ? JSON.parse(readFileSync('amplify.local.json', 'utf8')).local?.endpoint
  : null;
const url = process.env.AMPLIFY_BACKEND_URL ?? recorded ?? 'http://localhost:3001';
if (new URL(url).hostname !== 'localhost')
  throw new Error(`Refusing to seed ${url}: not a local stack`);

const HOST = { email: 'host@example.com', password: 'yall-local-only-1', name: 'June Park' };
const connect = () => createClient(url, 'hpk_v1.local');
const must = ({ data, error }) => {
  if (error) throw new Error(`${error.code} ${error.message}`);
  return data;
};

const host = connect();
const signIn = await host.auth.signIn.email(HOST);
if (signIn.error) must(await host.auth.signUp.email(HOST));

const at = (days, hour) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};
const EVENTS = [
  [
    'supper',
    'Sunday supper at our place',
    'The Parks’',
    '418 Fountain St, Ann Arbor, MI',
    'Red sauce, too much bread, and the good olives.\nBring a chair if you have one.',
    5,
    18,
  ],
  ['porch', 'Porch hang', 'Back porch', '', 'Drinks and the string lights.', 9, 19],
  ['splash', 'Lake day', 'Independence Lake', '3200 Jennings Rd, Whitmore Lake, MI', '', 20, 11],
  [
    'confetti',
    'Mina turns six',
    'Gallup Park',
    '3000 Fuller Rd, Ann Arbor, MI',
    'Cake at two.',
    12,
    13,
  ],
  [
    'campfire',
    'Last fire of the season',
    'Our backyard',
    '',
    'S’mores handled. Bring layers.',
    15,
    20,
  ],
  ['snow', 'Sledding, then chili', 'Vets Park hill', '2150 Jackson Ave, Ann Arbor, MI', '', 2, 14],
];

must(await host.from('events').delete().gte('created_at', '2000-01-01'));
for (const [theme, title, location_name, address, description, days, hour] of EVENTS) {
  const [event] = must(
    await host
      .from('events')
      .insert({
        theme,
        title,
        location_name,
        address,
        description,
        host_name: 'June Park',
        starts_at: at(days, hour),
        ends_at: at(days, hour + 3),
        time_zone: 'America/Detroit',
        show_guest_list: true,
      })
      .select('slug'),
  );
  const guests = [
    ['Ana Ruiz', 'going', 2],
    ['Ben Osei', 'going', 1],
    ['Cy Tran', 'maybe', 1],
    ['Dee Walsh', 'no', 1],
  ];
  for (const [index, [name, status, size]] of guests.entries()) {
    must(
      await connect().rpc('submit_rsvp', {
        p_slug: event.slug,
        p_token: `seed-guest-${index}-${'0'.repeat(32)}`,
        p_name: name,
        p_status: status,
        p_party_size: size,
        p_note: index === 0 ? 'Bringing the salad!' : '',
      }),
    );
  }
  console.log(`${theme.padEnd(9)} /e/${event.slug}`);
}
console.log(`\nSign in as ${HOST.email} / ${HOST.password}`);
