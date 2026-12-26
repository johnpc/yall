import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { MutationCache, QueryClient } from '@tanstack/react-query';
import { showToast } from './toast';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: WEEK, staleTime: 5_000, retry: 1 } },
  // Optimistic writes roll back on failure; say so, or the change just seems to vanish.
  // Forms marked `inline` show the message themselves.
  mutationCache: new MutationCache({
    onError: (error, _input, _context, _result, mutation) => {
      if (!mutation.meta?.inline) showToast(error.message);
    },
  }),
});

/** Last week's events paint at once on launch, then refresh from the network. */
export const persistOptions = {
  persister: createSyncStoragePersister({ storage: window.localStorage, key: 'yall:cache' }),
  maxAge: WEEK,
  buster: '2',
};

/** The copy from the device is only for the first paint, however recent: everything in it refreshes. */
export const refreshRestored = (): void => void queryClient.invalidateQueries();
