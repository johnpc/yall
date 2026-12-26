import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../auth/useSession';
import { useCopyGuests } from '../guests/useGuests';
import { detailsFrom, draftFrom, draftProblem, moveStart, newDraft, type Draft } from './draft';
import type { HostEvent } from './eventsApi';
import { nextDraft } from './nextDraft';
import { useCreateEvent, useUpdateEvent } from './useEvents';

/** Form state for a new event, for editing `original`, or for the next one after it. */
export function useEventEditor(original?: HostEvent, next = false) {
  const { host } = useSession();
  const navigate = useNavigate();
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const copyGuests = useCopyGuests();
  const [draft, setDraft] = useState<Draft>(() => {
    if (!original) return newDraft(host?.name ?? '', new Date());
    return next ? nextDraft(original) : draftFrom(original);
  });
  const [problem, setProblem] = useState('');

  const change =
    <Key extends keyof Draft>(key: Key) =>
    (value: Draft[Key]) =>
      setDraft((current) =>
        key === 'starts' ? moveStart(current, String(value)) : { ...current, [key]: value },
      );

  const save = () => {
    const found = draftProblem(draft);
    setProblem(found);
    if (found) return;
    if (original && !next) {
      update.mutate({ id: original.id, change: detailsFrom(draft, original) });
      navigate(`/events/${original.id}`, { replace: true });
      return;
    }
    create.mutate(detailsFrom(draft), {
      // The next one starts with the same guest list; everyone gets a fresh personal link.
      onSuccess: async (event) => {
        if (original) await copyGuests(original.id, event.id);
        navigate(`/events/${event.id}`, { replace: true });
      },
    });
  };

  return {
    draft,
    change,
    save,
    // What stopped the save: a field to fix, or the server's refusal, right under the button.
    problem: problem || create.error?.message || update.error?.message || '',
    isSaving: create.isPending,
  };
}
