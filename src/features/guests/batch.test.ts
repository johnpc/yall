import { beforeEach, expect, it, vi } from 'vitest';
import { sampleEvent } from '../../testing/sampleEvent';
import { canTextEveryone, readReturn, textEveryoneLink } from './batch';

const { native } = vi.hoisted(() => ({ native: vi.fn(() => false) }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: native } }));
vi.mock('../../lib/backend', () => ({ backend: {} }));

const guest = (id: string, name: string, phone: string) => ({
  eventId: 'event-1',
  id,
  name,
  phone,
  textedAt: null,
});
const guests = [
  guest('keysam000001', 'Sam Lee', '989-555-0100'),
  guest('keyana000001', 'Ana Ruiz', '+1 989 555 0101'),
];
const parts = () => new URL(textEveryoneLink(sampleEvent(), guests)).searchParams;

beforeEach(() => native.mockReturnValue(false));

it('hands the shortcut each guest’s number and their own invite', () => {
  const { texts } = JSON.parse(parts().get('text') ?? '');
  expect(texts).toHaveLength(2);
  expect(texts[1]).toEqual({
    phone: '+1 989 555 0101',
    text: expect.stringMatching(/Sunday supper.*\/e\/event-1\?g=keyana000001$/),
  });
  expect(textEveryoneLink(sampleEvent(), guests)).not.toContain('+');
});

it('comes back to the event, in the browser or the app, saying who was texted', () => {
  const back = { eventId: 'event-1', ids: ['keysam000001', 'keyana000001'] };
  expect(readReturn(parts().get('x-success') ?? '')).toEqual(back);
  expect(readReturn(parts().get('x-error') ?? '')).toEqual({ eventId: 'event-1', ids: [] });
  native.mockReturnValue(true);
  expect(parts().get('x-success')).toMatch(/^yall:\/\/events\/event-1\?texted=/);
  expect(readReturn(parts().get('x-success') ?? '')).toEqual(back);
  expect(readReturn('https://yall.jpc.io/events/event-1')).toBeNull();
});

it('is offered only where Shortcuts exists', () => {
  const agent = vi.spyOn(navigator, 'userAgent', 'get');
  agent.mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)');
  expect(canTextEveryone()).toBe(true);
  agent.mockReturnValue('Mozilla/5.0 (Linux; Android 16; Pixel 9)');
  expect(canTextEveryone()).toBe(false);
});
