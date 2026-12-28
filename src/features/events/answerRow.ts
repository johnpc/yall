import { hostAnswerId } from '../../../shared/hostAnswer';
import type { RsvpStatus } from '../../../shared/invite';
import type { HostRsvp } from './eventsApi';

/** What the host says for a guest on the list who answered in person. */
export interface HostAnswer {
  eventId: string;
  guestId: string;
  name: string;
  status: RsvpStatus;
  /** Whether the host already answered for them, so the row is replaced, not added. */
  again: boolean;
}

/** The reply row a host's answer becomes, as the host app holds it. */
export const answerRow = ({ eventId, guestId, name, status }: HostAnswer): HostRsvp => {
  const now = new Date().toISOString();
  const id = hostAnswerId(guestId);
  return {
    eventId,
    id,
    guestId,
    name,
    status,
    partySize: 1,
    note: '',
    guests: [],
    createdAt: now,
    updatedAt: now,
  };
};
