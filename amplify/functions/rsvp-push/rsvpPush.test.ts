// @vitest-environment node
import type { PublishCommand, SNSClient } from '@aws-sdk/client-sns';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeTables } from '../../../e2e/fake/tables';
import type { RsvpItem } from '../../../server/items';
import { createDevices } from '../devices/devices';
import { createNotifier } from './notifier';
import { snsPush, type Push } from './pusher';

const PHONE = 'a'.repeat(64);
const reply = (change: Partial<RsvpItem> = {}): RsvpItem => ({
  id: 'r1',
  eventId: 'party',
  owner: 'june',
  name: 'Ana Ruiz',
  status: 'going',
  partySize: 2,
  note: '',
  createdAt: '1',
  updatedAt: '1',
  __typename: 'Rsvp',
  ...change,
});

describe('telling the host', () => {
  let world: ReturnType<typeof fakeTables>;
  const push = vi.fn<Push>();
  const devices = () => createDevices(world.db, 'devices');
  const notify = (change: Parameters<ReturnType<typeof createNotifier>>[0]) =>
    createNotifier({ db: world.db, eventTable: 'events', devices: devices(), push })(change);

  beforeEach(async () => {
    world = fakeTables();
    push.mockReset().mockResolvedValue(true);
    world.events.set('party', { id: 'party', title: 'Supper' } as never);
    await devices().remember('june', PHONE);
    await devices().remember('ned', 'b'.repeat(64));
  });

  it('sends a new reply to the host’s phones and no one else’s', async () => {
    await notify({ after: reply({ note: 'Bringing salad' }) });
    expect(push.mock.calls).toEqual([
      [
        PHONE,
        {
          title: 'Supper',
          body: 'Ana Ruiz is going, party of 2\n“Bringing salad”',
          eventId: 'party',
        },
      ],
    ]);
  });

  it('sends a change of answer, but not the same answer again', async () => {
    await notify({ before: reply(), after: reply({ updatedAt: '2' }) });
    expect(push).not.toHaveBeenCalled();
    await notify({ before: reply(), after: reply({ status: 'no' }) });
    expect(push.mock.calls[0]?.[1].body).toBe('Ana Ruiz updated their reply: can’t make it');
  });

  it('doesn’t tell the host about an answer they typed in themselves', async () => {
    await notify({ after: reply({ id: 'host-keysam000001', guestId: 'keysam000001' }) });
    expect(push).not.toHaveBeenCalled();
  });

  it('forgets a phone Apple says is gone', async () => {
    push.mockResolvedValue(false);
    await notify({ after: reply() });
    expect(await devices().of('june')).toEqual([]);
  });

  it('says nothing about an event that was just deleted', async () => {
    world.events.clear();
    await notify({ after: reply() });
    await notify({ before: reply() });
    expect(push).not.toHaveBeenCalled();
  });
});

describe('sending through SNS', () => {
  const notice = { title: 'Supper', body: 'Ana Ruiz is going', eventId: 'party' };
  const failing = (name: string) => ({
    send: vi.fn().mockRejectedValue(Object.assign(new Error('refused'), { name })),
  });

  it('links to the feed and groups by event', async () => {
    const send = vi.fn(async (_command: object) => ({ EndpointArn: 'endpoint' }));
    expect(await snsPush({ send } as never as SNSClient, 'app')(PHONE, notice)).toBe(true);
    const { input } = send.mock.calls[1]?.[0] as PublishCommand;
    expect(input.TargetArn).toBe('endpoint');
    expect(JSON.parse(JSON.parse(input.Message ?? '').APNS)).toEqual({
      aps: {
        alert: { title: 'Supper', body: 'Ana Ruiz is going' },
        sound: 'default',
        'thread-id': 'party',
      },
      link: '/activity',
    });
  });

  it('tells a gone phone from trouble worth a log line', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const gone = failing('EndpointDisabledException');
    expect(await snsPush(gone as never as SNSClient, 'app')(PHONE, notice)).toBe(false);
    expect(log).not.toHaveBeenCalled();
    const unmade = failing('NotFoundException');
    expect(await snsPush(unmade as never as SNSClient, 'app')(PHONE, notice)).toBe(true);
    expect(log).toHaveBeenCalledWith('Push skipped: NotFoundException refused');
  });
});
