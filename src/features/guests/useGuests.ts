import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useListMutation } from '../../lib/useListMutation';
import { addGuest, fetchGuests, removeGuest, type HostGuest } from './guestsApi';

const GUESTS_KEY = ['guests'];

/** The host's guest lists, refreshed with the events. */
export function useGuests(eventId: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: GUESTS_KEY,
    queryFn: fetchGuests,
    refetchInterval: 30_000,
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
