import { Capacitor } from '@capacitor/core';
import { siteOrigin } from '../../lib/inviteLink';
import type { HostEvent } from '../events/eventsApi';
import type { HostGuest } from './guestsApi';
import { MESSAGES } from './texts';

/** The name `public/yall-texts.shortcut` installs under. Built by `scripts/build-shortcut.mjs`. */
const SHORTCUT = 'yall-texts';
const STOPPED = 'stopped';

export const shortcutFile = (): string => `${siteOrigin()}/${SHORTCUT}.shortcut`;

/** Set once the shortcut has come back to this device: the how-to line can go. */
const RAN_KEY = 'yall:shortcut-ran';
export const shortcutHasRun = (): boolean => localStorage.getItem(RAN_KEY) !== null;
export const rememberShortcutRan = (): void => localStorage.setItem(RAN_KEY, '1');

/** Shortcuts, and so texting everyone at once, exists only on Apple's devices. */
export const canTextEveryone = (): boolean =>
  /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

/** Where Shortcuts comes back to: this event, saying who was texted. */
const returnTo = (eventId: string, texted: string): string =>
  `${Capacitor.isNativePlatform() ? 'yall:/' : siteOrigin()}/events/${eventId}?texted=${texted}`;

/**
 * Has the shortcut text each guest their own invite, one after the other. It calls back when
 * every text is on its way, so nobody is marked as texted before then.
 */
export function textEveryoneLink(event: HostEvent, guests: HostGuest[]): string {
  const texts = guests.map((guest) => ({
    phone: guest.phone,
    text: MESSAGES.invite(event, guest),
  }));
  const query = {
    name: SHORTCUT,
    input: 'text',
    text: JSON.stringify({ texts }),
    'x-success': returnTo(event.id, guests.map(({ id }) => id).join('-')),
    'x-cancel': returnTo(event.id, STOPPED),
    'x-error': returnTo(event.id, STOPPED),
  };
  // Not URLSearchParams: it writes spaces as "+", which Shortcuts would send as typed.
  const pairs = Object.entries(query).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return `shortcuts://x-callback-url/run-shortcut?${pairs.join('&')}`;
}

/** Who a return address says was texted; no one when the shortcut stopped. Null for any other address. */
export function readReturn(url: string): { eventId: string; ids: string[] } | null {
  const [, eventId = '', texted = ''] = /\/events\/([\w-]+)\?texted=([\w-]+)/.exec(url) ?? [];
  if (!eventId) return null;
  return { eventId, ids: texted === STOPPED ? [] : texted.split('-') };
}
