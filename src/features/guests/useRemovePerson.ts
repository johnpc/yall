import { useChoice } from '../../lib/useChoice';
import { useRemoveReply } from '../events/useRemoveReply';
import type { PersonRow } from './rows';
import { useRemoveGuest } from './useGuests';

/** Off the guest list, their reply removed, or (when they're both) whichever the host picks. */
export function useRemovePerson() {
  const removeGuest = useRemoveGuest();
  const removeReply = useRemoveReply();
  const choose = useChoice();
  return ({ name, guest, reply }: PersonRow) => {
    if (guest && reply)
      return choose({
        header: `Remove ${name}?`,
        notice: 'Their reply and their place on the list are separate.',
        options: [
          ['guest', 'Take them off the guest list'],
          ['reply', 'Remove their reply'],
        ],
        onPick: (id) => (id === 'guest' ? removeGuest.mutate(guest) : removeReply(reply)),
      });
    if (guest) return removeGuest.mutate(guest);
    if (reply) removeReply(reply);
  };
}
