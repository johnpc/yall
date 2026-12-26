import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../auth/useSession';
import { detailsFrom, draftFrom, draftProblem, moveStart, newDraft, type Draft } from './draft';
import type { HostEvent } from './eventsApi';
import { useCreateEvent, useUpdateEvent } from './useEvents';

/** Form state for a new event, or for editing `original`. */
export function useEventEditor(original?: HostEvent) {
  const { host } = useSession();
  const navigate = useNavigate();
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const [draft, setDraft] = useState<Draft>(() =>
    original ? draftFrom(original) : newDraft(host?.name ?? '', new Date()),
  );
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
    const details = detailsFrom(draft, original);
    if (original) {
      update.mutate({ id: original.id, change: details });
      navigate(`/events/${original.id}`, { replace: true });
    } else {
      create.mutate(details, {
        onSuccess: (event) => navigate(`/events/${event.id}`, { replace: true }),
      });
    }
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
