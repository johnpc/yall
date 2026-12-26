import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useEffect, useEffectEvent } from 'react';
import { showToast } from '../../lib/toast';
import { readReturn, rememberShortcutRan } from './batch';
import { useFreshGuests, useMarkTexted } from './useGuests';

const people = (count: number): string => (count === 1 ? '1 guest' : `${count} guests`);

/**
 * Marks guests as texted when Shortcuts comes back. The iOS app hears its own `yall://` address,
 * even one that launched it; on the web the page is opened at the return address.
 */
export function useTextedReturn(): void {
  const freshGuests = useFreshGuests();
  const mark = useMarkTexted();
  const receive = useEffectEvent(async (url: string) => {
    const back = readReturn(url);
    if (!back) return;
    const { eventId, ids } = back;
    // The page may have just opened on last visit's copy of the list.
    if (ids.length) await freshGuests().catch(() => null);
    if (ids.length) mark.mutate({ eventId, ids, textedAt: new Date().toISOString() });
    if (ids.length) rememberShortcutRan();
    showToast(
      ids.length
        ? `Texted ${people(ids.length)}`
        : 'The texts stopped part-way. Check Messages, then tap “Mark texted” for anyone who got theirs.',
    );
  });
  useEffect(() => {
    const opened = window.location.href;
    // Once is enough: reloading the page must not mark them again.
    if (readReturn(opened))
      window.history.replaceState(window.history.state, '', window.location.pathname);
    void receive(opened);
    if (!Capacitor.isNativePlatform()) return;
    const listening = App.addListener('appUrlOpen', ({ url }) => void receive(url));
    return () => void listening.then((listener) => listener.remove());
  }, []);
}
