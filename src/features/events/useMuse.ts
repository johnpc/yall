import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useChoice } from '../../lib/useChoice';
import { detailsFrom, type ChangeDraft, type Draft } from './draft';
import { makeBanner, writeDetails } from './museApi';
import { eventWhen } from './summary';

const VIBES = [
  ['hype', 'Hype'],
  ['chill', 'Chill'],
  ['cozy', 'Cozy'],
  ['fancy', 'Fancy'],
  ['family', 'Family'],
] as const;

/** App Review wants hosts told, before it happens, which company's AI gets what. */
const NOTICES = {
  details: 'This sends your event’s details to Claude, an AI made by Anthropic.',
  banner: 'This sends your event’s name to Gemini, an AI made by Google.',
};

/** Asks for a vibe, then has the muse make something in it. Picking one is the host's go-ahead. */
function useMuse(title: string, notice: string, make: (vibe: string) => Promise<void>) {
  const choose = useChoice();
  const [needsName, setNeedsName] = useState(false);
  // The button shows its own message, so no toast.
  const work = useMutation({ mutationFn: make, meta: { inline: true } });
  const start = () => {
    const isUnnamed = !title.trim();
    setNeedsName(isUnnamed);
    if (!isUnnamed)
      choose({ header: 'What’s the vibe?', notice, options: VIBES, onPick: work.mutate });
  };
  const isUnnamed = needsName && !title.trim();
  return {
    start,
    isBusy: work.isPending,
    problem: isUnnamed ? 'Give your event a name first.' : (work.error?.message ?? ''),
  };
}

/** Writes the details from the event and whatever the host has typed, which stays one tap away. */
export function useDetailsMuse(draft: Draft, change: ChangeDraft) {
  const [own, setOwn] = useState('');
  const muse = useMuse(draft.title, NOTICES.details, async (vibe) => {
    const description = await writeDetails({
      title: draft.title.trim(),
      vibe,
      when: eventWhen(detailsFrom(draft)),
      place: [draft.locationName, draft.address].filter(Boolean).join(', '),
      callLink: draft.callLink,
      hints: own || draft.description,
    });
    setOwn(own || draft.description);
    change('description')(description);
  });
  const restore = () => {
    change('description')(own);
    setOwn('');
  };
  return { ...muse, hasOwn: own !== '', restore };
}

export const useBannerMuse = (draft: Draft, change: ChangeDraft) =>
  useMuse(draft.title, NOTICES.banner, async (vibe) =>
    change('bannerKey')(await makeBanner(draft.title.trim(), vibe, draft.theme)),
  );
