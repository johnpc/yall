import type { Rsvp } from './invite';

const NEW = { going: 'is going', maybe: 'might come', no: 'can’t make it' } as const;
const UPDATED = { going: 'going', maybe: 'maybe', no: 'can’t make it' } as const;

/** "Ana Ruiz is going, party of 3": one reply as news, on a notification and in the activity feed. */
export function replyNews(
  { name, status, partySize }: Pick<Rsvp, 'name' | 'status' | 'partySize'>,
  updated: boolean,
): string {
  const party = status !== 'no' && partySize > 1 ? `, party of ${partySize}` : '';
  return updated
    ? `${name} updated their reply: ${UPDATED[status]}${party}`
    : `${name} ${NEW[status]}${party}`;
}
