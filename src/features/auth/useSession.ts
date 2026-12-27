import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { persistOptions } from '../../lib/queryClient';
import { forgetDevice } from '../activity/pushApi';
import { fetchHost, signOut } from './authApi';

const SESSION_KEY = ['session'];

/** The signed-in host. The last known one is cached, so returning hosts never see a flash of sign-in. */
export function useSession() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: SESSION_KEY,
    queryFn: fetchHost,
    staleTime: 60_000,
  });
  return {
    host: data ?? null,
    isLoading: isPending,
    isError: isError && !data,
    retry: () => void refetch(),
  };
}

/** Forgets everything on this device and starts over at the front door. */
export async function leave(client: ReturnType<typeof useQueryClient>): Promise<void> {
  client.clear();
  await persistOptions.persister.removeClient();
  window.location.assign('/');
}

/** Set once anyone signs in on this device; from then on the form opens on sign-in, not sign-up. */
const RETURNING_KEY = 'yall:returning';
export const isReturning = (): boolean => localStorage.getItem(RETURNING_KEY) !== null;

/** What every way of signing in does last: remember the device and load the host. */
export function useFinishSignIn() {
  const client = useQueryClient();
  return () => {
    localStorage.setItem(RETURNING_KEY, '1');
    return client.invalidateQueries({ queryKey: SESSION_KEY });
  };
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => forgetDevice().then(signOut),
    onSuccess: () => leave(client),
  });
}
