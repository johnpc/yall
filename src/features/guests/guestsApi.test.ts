import { beforeEach, expect, it, vi } from 'vitest';
import * as authApi from '../auth/authApi';
import { addGuest, fetchGuests, markTexted, removeGuest } from './guestsApi';

const { Guest } = vi.hoisted(() => ({
  Guest: { guestsByOwner: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
}));
vi.mock('../../lib/backend', () => ({ backend: { models: { Guest } } }));
const row = { eventId: 'e1', id: 'g1', name: 'Sam Lee', phone: '989' };

beforeEach(() => {
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({ owner: 'h', name: 'June', email: 'j@x.io' });
  for (const call of Object.values(Guest)) call.mockReset().mockResolvedValue({ data: null });
});

it('reads guests from before yall remembered texts as not texted', async () => {
  Guest.guestsByOwner.mockResolvedValue({ data: [row] });
  expect(await fetchGuests()).toEqual([{ ...row, textedAt: null }]);
});

it('adds and removes a guest', async () => {
  const guest = await addGuest('e1', ' Sam Lee ', '989');
  expect(guest).toMatchObject({ name: 'Sam Lee', textedAt: null });
  await removeGuest(guest);
  expect(Guest.delete).toHaveBeenCalledWith({ eventId: 'e1', id: guest.id });
});

it('saves who was texted, one row each', async () => {
  const textedAt = '2026-12-26T12:00:00.000Z';
  await markTexted({ eventId: 'e1', ids: ['g1', 'g2'], textedAt });
  expect(Guest.update.mock.calls).toEqual([
    [{ eventId: 'e1', id: 'g1', textedAt }],
    [{ eventId: 'e1', id: 'g2', textedAt }],
  ]);
});
