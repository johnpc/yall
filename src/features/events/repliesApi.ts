import { backend } from '../../lib/backend';
import { unwrap } from './appsync';
import { answerRow, type HostAnswer } from './answerRow';
import type { HostRsvp } from './eventsApi';

/** Writes to single replies: the host removing one, or answering for a guest in person. */
export async function removeRsvp({ eventId, id }: Pick<HostRsvp, 'eventId' | 'id'>): Promise<void> {
  await unwrap(backend.models.Rsvp.delete({ eventId, id }), 'Couldn’t remove that reply.');
}

export async function answerFor(answer: HostAnswer): Promise<void> {
  const { createdAt: _c, updatedAt: _u, ...row } = answerRow(answer);
  const write = answer.again ? backend.models.Rsvp.update(row) : backend.models.Rsvp.create(row);
  await unwrap(write, 'Couldn’t save that answer.');
}
