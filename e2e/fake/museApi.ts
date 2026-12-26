import type { DetailsBrief } from '../../src/features/events/museApi';

const BLURBS: Record<string, string> = {
  hype: 'This one’s going to be loud. Come ready to dance, eat too much and count down together!',
  chill: 'Nothing fancy, just good people and good food. Come by whenever, leave whenever.',
  cozy: 'Warm drinks, soft lights and room on the couch for everyone. Bring slippers if you like.',
  fancy: 'An evening worth dressing up for. Cocktails from seven, a proper table after.',
  family:
    'Kids welcome, dogs welcome, early bedtimes understood. There’ll be food for picky eaters.',
};

/** The fake muse: a canned blurb per vibe, so the acceptance tests never call a model. */
export async function writeDetails({ vibe, title }: DetailsBrief): Promise<string> {
  const blurb = BLURBS[vibe] ?? BLURBS.chill ?? '';
  return `${title}: ${blurb}`;
}

/** The fake muse draws nothing: the key names the theme, and the fake banners draw its art. */
export const makeBanner = async (_title: string, vibe: string, theme: string): Promise<string> =>
  `banners/fake-${theme}-${vibe}.png`;
