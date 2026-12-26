import type { Invited } from '../../../shared/roster';
import { newSlug } from '../../../shared/slug';
import { backend } from '../../lib/backend';
import { fetchHost } from '../auth/authApi';
import { allPages, unwrap } from '../events/appsync';

/** A guest-list entry as the host sees it. */
export type HostGuest = Invited & { eventId: string };

/** Everyone on every guest list of this host's, in one trip. */
export async function fetchGuests(): Promise<HostGuest[]> {
  const owner = (await fetchHost())?.owner ?? '';
  const rows = await allPages((nextToken) =>
    backend.models.Guest.guestsByOwner({ owner }, { limit: 1000, nextToken }),
  );
  return rows.map(({ eventId, id, name, phone, textedAt }) => ({
    eventId,
    id,
    name,
    phone,
    textedAt: textedAt ?? null,
  }));
}

/** Adds someone to an event's list. The id is the secret in their personal link. */
export async function addGuest(eventId: string, name: string, phone: string): Promise<HostGuest> {
  const guest = { eventId, id: newSlug(), name: name.trim(), phone: phone.trim() };
  await unwrap(backend.models.Guest.create(guest), 'Couldn’t add them. Try again.');
  return { ...guest, textedAt: null };
}

export async function removeGuest({ eventId, id }: HostGuest): Promise<void> {
  await unwrap(backend.models.Guest.delete({ eventId, id }), 'Couldn’t remove them.');
}

/** Guests of one event the invite went out to, or with null, didn't after all. */
export interface Texted {
  eventId: string;
  ids: string[];
  textedAt: string | null;
}

export async function markTexted({ eventId, ids, textedAt }: Texted): Promise<void> {
  await Promise.all(
    ids.map((id) =>
      unwrap(
        backend.models.Guest.update({ eventId, id, textedAt }),
        'Couldn’t save who you’ve texted.',
      ),
    ),
  );
}
