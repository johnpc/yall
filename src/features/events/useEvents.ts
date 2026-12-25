import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useListMutation } from '../../lib/useListMutation';
import {
  createEvent,
  deleteEvent,
  fetchEvents,
  removeRsvp,
  updateEvent,
  type EventChange,
  type HostEvent,
  type RsvpRemoval,
} from './eventsApi';

const EVENTS_KEY = ['events'];

/** The host's events. Polls while the app is on screen, so replies appear on their own. */
export function useEvents() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: EVENTS_KEY,
    queryFn: fetchEvents,
    refetchInterval: 10_000,
  });
  return {
    events: data ?? [],
    isLoading: isPending,
    isError: isError && !data,
    retry: () => void refetch(),
  };
}

export function useEvent(id: string) {
  const { events, ...state } = useEvents();
  return { event: events.find((event) => event.id === id) ?? null, ...state };
}

export function useCreateEvent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    onSuccess: (event) =>
      client.setQueryData<HostEvent[]>(EVENTS_KEY, (list) => [...(list ?? []), event]),
  });
}

export const useUpdateEvent = () =>
  useListMutation<HostEvent, EventChange>(EVENTS_KEY, updateEvent, (list, { id, change }) =>
    list.map((event) => (event.id === id ? { ...event, ...change } : event)),
  );

export const useDeleteEvent = () =>
  useListMutation<HostEvent, string>(EVENTS_KEY, deleteEvent, (list, id) =>
    list.filter((event) => event.id !== id),
  );

export const useRemoveRsvp = () =>
  useListMutation<HostEvent, RsvpRemoval>(EVENTS_KEY, removeRsvp, (list, { eventId, rsvpId }) =>
    list.map((event) =>
      event.id === eventId
        ? { ...event, rsvps: event.rsvps.filter((rsvp) => rsvp.id !== rsvpId) }
        : event,
    ),
  );
