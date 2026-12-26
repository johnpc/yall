import { MUSE_RESTING } from '../../../shared/muse';
import { backend } from '../../lib/backend';

export interface DetailsBrief {
  title: string;
  vibe: string;
  when: string;
  place: string;
  callLink: string;
  hints: string;
}

/** Unwraps a custom mutation, which reports failure beside the data. */
async function answer<Data>(
  call: Promise<{ data: Data | null; errors?: { message: string }[] }>,
  sentence: string,
): Promise<Data> {
  const result = await call;
  if (result.errors?.length || !result.data) {
    console.error(result.errors);
    const resting = result.errors?.some(({ message }) => message === MUSE_RESTING);
    throw new Error(resting ? MUSE_RESTING : sentence);
  }
  return result.data;
}

/** The muse writes the details blurb in the host's chosen vibe. */
export const writeDetails = async (brief: DetailsBrief): Promise<string> =>
  (await answer(backend.mutations.writeDetails(brief), 'The muse couldn’t write that. Try again.'))
    .description;

/** The muse draws a banner; the key goes on the event. */
export const makeBanner = async (title: string, vibe: string, theme: string): Promise<string> =>
  (
    await answer(
      backend.mutations.makeBanner({ title, vibe, theme }),
      'The muse couldn’t draw that. Try again.',
    )
  ).key;
