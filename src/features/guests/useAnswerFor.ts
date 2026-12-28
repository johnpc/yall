import { byHost } from '../../../shared/hostAnswer';
import { isRsvpStatus } from '../../../shared/invite';
import { useChoice } from '../../lib/useChoice';
import type { HostEvent } from '../events/eventsApi';
import { useAnswerFor as useAnswerMutation, useRemoveRsvp } from '../events/useEvents';
import type { PersonRow } from './rows';

const CHOICES = [
  ['going', 'Going'],
  ['maybe', 'Maybe'],
  ['no', 'Can’t go'],
] as const;

/** Whether the host may answer for this person: on the list, and not answered for by anyone else. */
export const canAnswerFor = ({ guest, reply, via }: PersonRow): boolean =>
  Boolean(guest) && !via && (!reply || byHost(reply));

/** Asks Going, Maybe or Can't go for a guest who told the host in person; or takes it back. */
export function useAnswerFor(event: HostEvent) {
  const answer = useAnswerMutation();
  const remove = useRemoveRsvp();
  const choose = useChoice();
  return ({ name, guest, reply }: PersonRow) => {
    if (!guest) return;
    const options = [...CHOICES, ...(reply ? [['clear', 'Clear their answer'] as const] : [])];
    choose({
      header: `RSVP for ${name}`,
      notice: 'For when they told you in person. If they reply with their link, theirs counts.',
      options,
      onPick: (id) => {
        if (isRsvpStatus(id)) {
          const again = Boolean(reply);
          return answer.mutate({ eventId: event.id, guestId: guest.id, name, status: id, again });
        }
        if (reply) remove.mutate(reply);
      },
    });
  };
}
