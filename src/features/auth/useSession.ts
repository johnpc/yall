import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { persistOptions } from '../../lib/queryClient';
import { fetchHost, signOut } from './authApi';

export const SESSION_KEY = ['session'];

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

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({ mutationFn: signOut, onSuccess: () => leave(client) });
}
