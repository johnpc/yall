import type { HostGuest, Texted } from '../../src/features/guests/guestsApi';
import { newSlug } from '../../shared/slug';
import { fetchHost } from './authApi';
import type { FakeCall } from './world';

type Unowned<Call> = Call extends FakeCall ? Omit<Call, 'owner'> : never;

async function ask(call: Unowned<FakeCall>): Promise<HostGuest[]> {
  const owner = (await fetchHost())?.owner ?? '';
  const answer = await fetch('/fake', { method: 'POST', body: JSON.stringify({ ...call, owner }) });
  const { guests } = (await answer.json()) as { guests: HostGuest[] };
  return guests;
}

export const fetchGuests = () => ask({ op: 'listGuests' });

export async function addGuest(eventId: string, name: string, phone: string): Promise<HostGuest> {
  const guest = { eventId, id: newSlug(), name: name.trim(), phone: phone.trim(), textedAt: null };
  await ask({ op: 'addGuest', guest });
  return guest;
}

export const removeGuest = async ({ eventId, id }: HostGuest) =>
  void (await ask({ op: 'removeGuest', eventId, id }));

export const markTexted = async (texted: Texted) =>
  void (await ask({ op: 'markTexted', ...texted }));
