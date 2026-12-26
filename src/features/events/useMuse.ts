import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import type { Draft } from './draft';
import { makeBanner, writeDetails } from './museApi';
import { eventWhen } from './summary';
import { detailsFrom } from './draft';

export const VIBES = [
  ['hype', 'Hype'],
  ['chill', 'Chill'],
  ['cozy', 'Cozy'],
  ['fancy', 'Fancy'],
  ['family', 'Family'],
] as const;

/** The host's muse: pick a vibe, then have the details written or a banner drawn. */
export function useMuse(
  draft: Draft,
  change: <K extends keyof Draft>(key: K) => (v: Draft[K]) => void,
) {
  const [vibe, setVibe] = useState('');
  const title = draft.title.trim() || 'a get-together';
  const write = useMutation({
    mutationFn: () =>
      writeDetails({
        title,
        vibe,
        when: eventWhen(detailsFrom(draft)),
        place: [draft.locationName, draft.address].filter(Boolean).join(', '),
        callLink: draft.callLink,
        hints: draft.description,
      }),
    onSuccess: (description) => change('description')(description),
  });
  const draw = useMutation({
    mutationFn: () => makeBanner(title, vibe, draft.theme),
    onSuccess: (key) => change('bannerKey')(key),
  });
  return {
    vibe,
    setVibe,
    write: () => write.mutate(),
    draw: () => draw.mutate(),
    isWriting: write.isPending,
    isDrawing: draw.isPending,
    clearBanner: () => change('bannerKey')(''),
  };
}
