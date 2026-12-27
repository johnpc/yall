import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { backend } from '../../lib/backend';
import { unwrap } from '../events/appsync';

/** `none` where yall can't notify: only the iOS app can. */
export type Permission = 'none' | 'ask' | 'on' | 'off';

const TOKEN_KEY = 'yall:device';
const canPush = (): boolean => Capacitor.getPlatform() === 'ios';

const PERMISSIONS: Record<string, Permission> = { granted: 'on', denied: 'off' };

export async function readPermission(): Promise<Permission> {
  if (!canPush()) return 'none';
  return PERMISSIONS[(await PushNotifications.checkPermissions()).receive] ?? 'ask';
}

/** Shows iOS's own question, which it asks only once. */
export async function askPermission(): Promise<Permission> {
  const { receive } = await PushNotifications.requestPermissions();
  if (receive === 'granted') await PushNotifications.register();
  return PERMISSIONS[receive] ?? 'ask';
}

const tell = (token: string, keep: boolean) =>
  unwrap(backend.mutations.rememberDevice({ token, keep }), 'Couldn’t set up notifications.');

/**
 * Keeps this phone's address with Apple up to date (it can change between launches), and calls
 * `onTap` when the host taps a notification, even the one that opened the app.
 */
export function startPush(onTap: () => void): () => void {
  if (!canPush()) return () => undefined;
  const listeners = [
    PushNotifications.addListener('registration', ({ value }) => {
      localStorage.setItem(TOKEN_KEY, value);
      tell(value, true).catch((error: Error) => console.error(error));
    }),
    PushNotifications.addListener('pushNotificationActionPerformed', onTap),
  ];
  void Promise.all(listeners)
    .then(readPermission)
    .then((permission) => (permission === 'on' ? PushNotifications.register() : undefined))
    .catch((error: Error) => console.error(error));
  return () => listeners.forEach((listener) => void listener.then((l) => l.remove()));
}

/** Before signing out: this phone is no longer this host's. Signing out goes ahead regardless. */
export async function forgetDevice(): Promise<void> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  await tell(token, false).catch((error: Error) => console.error(error));
  localStorage.removeItem(TOKEN_KEY);
}
