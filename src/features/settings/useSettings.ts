import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useConfirm } from '../../lib/useConfirm';
import { deleteAccount } from '../auth/authApi';
import { leave, useSession, useSignOut } from '../auth/useSession';
import { disconnectAll } from '../connect/connectApi';
import { deleteEvent, fetchEvents } from '../events/eventsApi';
import { APPEARANCES, readAppearance, saveAppearance } from './appearance';

/** Connected apps go first, so none can add an event while the rest goes. The sign-in goes last. */
async function eraseAccount(): Promise<void> {
  await disconnectAll();
  for (const event of await fetchEvents()) await deleteEvent(event);
  await deleteAccount();
}

export function useSettings() {
  const [appearance, setAppearance] = useState(readAppearance);
  const { host } = useSession();
  const signOut = useSignOut();
  const client = useQueryClient();
  const erase = useMutation({ mutationFn: eraseAccount, onSuccess: () => leave(client) });
  const ask = useConfirm();

  const chooseAppearance = (value: string | number | undefined) => {
    const choice = APPEARANCES.find((option) => option === value);
    if (!choice) return;
    saveAppearance(choice);
    setAppearance(choice);
  };

  return {
    appearance,
    appearances: APPEARANCES,
    chooseAppearance,
    email: host?.email ?? '',
    signOut: () => signOut.mutate(),
    isErasing: erase.isPending,
    deleteAccount: () =>
      ask({
        header: 'Delete your account?',
        message:
          'Every event you made, every reply to them, and your sign-in are deleted. This can’t be undone.',
        confirm: 'Delete everything',
        onConfirm: () => erase.mutate(),
      }),
  };
}
