import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useListMutation } from '../../lib/useListMutation';
import {
  addGuest,
  fetchGuests,
  markTexted,
  removeGuest,
  type HostGuest,
  type Texted,
} from './guestsApi';

const GUESTS_KEY = ['guests'];

/** The host's guest lists, refreshed with the events. */
export function useGuests(eventId: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: GUESTS_KEY,
    queryFn: fetchGuests,
    refetchInterval: 30_000,
    // The copy kept on the device may not know who was just texted; never trust it for long.
    refetchOnMount: 'always',
  });
  return {
    guests: (data ?? []).filter((guest) => guest.eventId === eventId),
    isLoading: isPending,
    isError: isError && !data,
    retry: () => void refetch(),
  };
}

export function useAddGuest() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, name, phone }: { eventId: string; name: string; phone: string }) =>
      addGuest(eventId, name, phone),
    meta: { inline: true },
    onSuccess: (guest) =>
      client.setQueryData<HostGuest[]>(GUESTS_KEY, (list) => [...(list ?? []), guest]),
  });
}

export const useRemoveGuest = () =>
  useListMutation<HostGuest, HostGuest>(GUESTS_KEY, removeGuest, (list, { id }) =>
    list.filter((guest) => guest.id !== id),
  );

/** Remembers who the invite went out to, on every device the host uses. */
export const useMarkTexted = () =>
  useListMutation<HostGuest, Texted>(GUESTS_KEY, markTexted, (list, { eventId, ids, textedAt }) =>
    list.map((guest) =>
      guest.eventId === eventId && ids.includes(guest.id) ? { ...guest, textedAt } : guest,
    ),
  );

/** The guest lists as the server has them now, for writes that mustn't land on an old copy. */
export function useFreshGuests() {
  const client = useQueryClient();
  return () => client.fetchQuery({ queryKey: GUESTS_KEY, queryFn: fetchGuests, staleTime: 0 });
}

/** Puts one event's guest list on another, one new personal link each. Failures are logged, not fatal. */
export function useCopyGuests() {
  const client = useQueryClient();
  return async (from: string, to: string): Promise<void> => {
    const list = client.getQueryData<HostGuest[]>(GUESTS_KEY) ?? (await fetchGuests());
    const copies: HostGuest[] = [];
    for (const guest of list.filter((entry) => entry.eventId === from))
      await addGuest(to, guest.name, guest.phone).then(
        (copy) => copies.push(copy),
        (error: Error) => console.error(error),
      );
    client.setQueryData<HostGuest[]>(GUESTS_KEY, (current) => [...(current ?? []), ...copies]);
  };
}
