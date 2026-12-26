import { THEMES } from '../../../shared/themes';

/** The moods a host can pick; anything else falls back to the first. */
const VIBES = ['hype', 'chill', 'cozy', 'fancy', 'family'] as const;
export type Vibe = (typeof VIBES)[number];

export const asVibe = (value: string): Vibe =>
  VIBES.find((vibe) => vibe === value.trim().toLowerCase()) ?? VIBES[0];

const TONE: Record<Vibe, string> = {
  hype: 'loud, electric, can’t-wait energy; short punchy sentences; exclamation marks allowed, sparingly',
  chill: 'easygoing, low-key, come-as-you-are; relaxed sentences, no pressure',
  cozy: 'warm, intimate, homey; soft and inviting, mentions comfort',
  fancy: 'polished and a little elegant; confident, understated, no slang',
  family: 'welcoming to all ages; clear, kind, practical about kids and food',
};

export interface Brief {
  title: string;
  vibe: Vibe;
  when: string;
  place: string;
  callLink: string;
  hints: string;
}

export const DETAILS_SYSTEM =
  'You write the short "details" blurb for a party invitation. Write in the host’s own voice, first person plural ' +
  'when natural. Plain text, 2 to 4 sentences, under 420 characters, no headings, no emoji, no hashtags, ' +
  'no quotation marks around the whole thing. Never invent facts the brief doesn’t give (no made-up times, ' +
  'addresses, prices or dress codes); the time and place are shown elsewhere on the invite, so don’t repeat ' +
  'them unless the brief’s hints ask you to. Keep any web address from the hints exactly as written.';

export const detailsPrompt = ({ title, vibe, when, place, callLink, hints }: Brief): string =>
  [
    `Event: ${title}`,
    `Vibe: ${vibe} (${TONE[vibe]})`,
    `When: ${when}`,
    place ? `Place: ${place}` : 'Place: not given',
    callLink ? `Video call link guests can join: ${callLink}` : '',
    hints ? `Host’s notes to work in: ${hints}` : 'Host’s notes: none',
    'Write the details blurb now.',
  ]
    .filter(Boolean)
    .join('\n');

const LOOK: Record<Vibe, string> = {
  hype: 'bursting with confetti, light streaks and motion, bold saturated shapes',
  chill: 'soft gradients, gentle shapes, lots of calm negative space',
  cozy: 'warm lamplight, blankets, mugs, rounded friendly shapes',
  fancy: 'elegant geometry, fine gold lines, deep rich tones',
  family: 'bright, playful, friendly shapes a kid would like, sunny and clear',
};

/** What to draw for the invite's banner. The theme lends its palette so the page still matches. */
export function bannerPrompt(title: string, vibe: Vibe, themeId: string): string {
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  return (
    `A wide festive banner illustration for a gathering called “${title}”. ` +
    `Mood: ${vibe}: ${LOOK[vibe]}. Flat vector illustration style, clean edges, no gradients harsher than the mood needs. ` +
    `Palette built on ${theme.bg} (ground), ${theme.accent} (highlight), ${theme.ink} (light) and ${theme.pop} (depth). ` +
    'Absolutely no text, letters, numbers, logos or watermarks. No people’s faces. 16:9, edge to edge, suitable as a card header.'
  );
}
