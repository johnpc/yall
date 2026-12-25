// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { Json } from '../shared/json';
import { sampleInvite } from '../shared/testing/sampleInvite';
import { connectAsGuest, createInviteStore } from './inviteStore';

const rsvp = { name: 'Ana', status: 'going', partySize: 2, note: '' } as const;

/** A store whose backend answers every call with `body`. */
function storeAnswering(body: Json, status = 200) {
  const fetch = vi.fn(
    async (..._call: Parameters<typeof globalThis.fetch>) =>
      new Response(status === 204 ? null : JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  );
  return { store: createInviteStore(connectAsGuest(fetch)), fetch };
}
const failure = (message: string): Json => ({ code: 'P0001', message, details: null, hint: null });

vi.stubEnv('AMPLIFY_BACKEND_URL', 'http://localhost:1');

describe('createInviteStore', () => {
  it('finds an invite', async () => {
    const wire: Json = JSON.parse(JSON.stringify(sampleInvite()));
    expect(await storeAnswering(wire).store.find('abc')).toEqual(sampleInvite());
    expect(await storeAnswering(null).store.find('abc')).toBeNull();
  });

  it('finds a guest’s own reply', async () => {
    expect(await storeAnswering({ ...rsvp }).store.findReply('abc', 'token')).toEqual(rsvp);
  });

  it('sends a reply', async () => {
    const { store, fetch } = storeAnswering(null, 204);
    expect(await store.reply('abc', 'token', rsvp)).toBeNull();
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(fetch.mock.calls[0]?.[0])).toBe('http://localhost:1/rest/rpc/submit_rsvp');
  });

  it('separates a refusal from a fault', async () => {
    expect(await storeAnswering(failure('event_over'), 400).store.reply('abc', 'token', rsvp)).toBe(
      'event_over',
    );
    const broken = storeAnswering(failure('boom'), 400).store;
    await expect(broken.reply('abc', 'token', rsvp)).rejects.toThrow('boom');
    await expect(broken.find('abc')).rejects.toThrow('boom');
    await expect(broken.findReply('abc', 'token')).rejects.toThrow('boom');
  });
});
