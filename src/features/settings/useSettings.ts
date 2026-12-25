import { useState } from 'react';
import { useSession, useSignOut } from '../auth/useSession';
import { APPEARANCES, readAppearance, saveAppearance } from './appearance';

export function useSettings() {
  const [appearance, setAppearance] = useState(readAppearance);
  const { host } = useSession();
  const signOut = useSignOut();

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
  };
}
