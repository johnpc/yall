// @vitest-environment node
import { AdminDeleteUserCommand } from '@aws-sdk/client-cognito-identity-provider';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeTables } from '../../../e2e/fake/tables';
import { createEraser, ownerOf } from './erase';

const june = { sub: 'june-sub', username: 'june' };
const ned = { sub: 'ned-sub', username: 'ned' };
const owner = ownerOf(june);

const s3 = { send: vi.fn<(command: DeleteObjectCommand) => Promise<object>>(async () => ({})) };
const cognito = {
  send: vi.fn<(command: AdminDeleteUserCommand) => Promise<object>>(async () => ({})),
};
const unlinkApple = vi.fn(async () => undefined);
let world: ReturnType<typeof fakeTables>;

/** Rows for two hosts, so the test can tell "june's" from "everyone's". */
function seed() {
  const stamp = { createdAt: 'now', updatedAt: 'now', startsAt: '2027-01-01T01:00:00Z' };
  const event = (id: string, who: typeof june, bannerKey?: string) =>
    world.events.set(id, { id, owner: ownerOf(who), title: id, ...stamp, bannerKey } as never);
  event('party', june, 'banners/party.png');
  event('brunch', june);
  event('neds', ned, 'banners/neds.png');
  world.rsvps.set('party/r1', { eventId: 'party', id: 'r1', owner } as never);
  world.rsvps.set('neds/r2', { eventId: 'neds', id: 'r2', owner: ownerOf(ned) } as never);
  world.guests.set('party/g1', { eventId: 'party', id: 'g1', owner } as never);
  world.grants.set('grant1', { id: 'grant1', owner });
  world.grants.set('grant2', { id: 'grant2', owner: ownerOf(ned) });
  world.devices.set('phone1', { id: 'phone1', owner });
  world.devices.set('phone2', { id: 'phone2', owner: ownerOf(ned) });
}

beforeEach(() => {
  world = fakeTables();
  seed();
  s3.send.mockClear();
  cognito.send.mockClear();
  unlinkApple.mockClear();
});

const erase = () =>
  createEraser({
    db: world.db,
    s3: s3 as never,
    cognito: cognito as never,
    tables: {
      events: 'events',
      rsvps: 'rsvps',
      guests: 'guests',
      grants: 'grants',
      devices: 'devices',
    },
    bucket: 'banners',
    userPoolId: 'pool',
    unlinkApple,
  })(june);

describe('erasing an account', () => {
  it('removes everything of the host’s and nothing of anyone else’s', async () => {
    await erase();
    expect([...world.events.keys()]).toEqual(['neds']);
    expect([...world.rsvps.keys()]).toEqual(['neds/r2']);
    expect(world.guests.size).toBe(0);
    expect([...world.grants.keys()]).toEqual(['grant2']);
    expect([...world.devices.keys()]).toEqual(['phone2']);
  });

  it('throws away the banners the muse drew for them', async () => {
    await erase();
    const keys = s3.send.mock.calls.map(([command]) => command.input.Key);
    expect(keys).toEqual(['banners/party.png']);
  });

  it('unlinks Apple and deletes the sign-in last, by Cognito username', async () => {
    await erase();
    expect(unlinkApple).toHaveBeenCalledWith('june-sub');
    expect(cognito.send.mock.calls[0]?.[0].input).toEqual({ UserPoolId: 'pool', Username: 'june' });
    const order = [unlinkApple, cognito.send].map((fn) => fn.mock.invocationCallOrder[0] ?? 0);
    expect(order[0]).toBeLessThan(order[1] ?? 0);
  });

  it('keeps the sign-in when the data can’t be removed, so the host can try again', async () => {
    world.db.send = vi.fn(async () => {
      throw new Error('DynamoDB is having a day');
    }) as never;
    await expect(erase()).rejects.toThrow('having a day');
    expect(cognito.send).not.toHaveBeenCalled();
  });
});
