import { useConfirm } from '../../lib/useConfirm';
import type { HostRsvp } from './eventsApi';
import { useRemoveRsvp } from './useEvents';

export function useRemoveReply(eventId: string) {
  const remove = useRemoveRsvp();
  const ask = useConfirm();
  return (rsvp: HostRsvp) =>
    ask({
      header: `Remove ${rsvp.name}?`,
      message: 'Their reply disappears from the list. They can reply again with the link.',
      confirm: 'Remove',
      onConfirm: () => remove.mutate({ eventId, rsvpId: rsvp.id }),
    });
}
