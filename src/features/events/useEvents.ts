import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useListMutation } from '../../lib/useListMutation';
import { answerRow, type HostAnswer } from './answerRow';
import { answerFor, removeRsvp } from './repliesApi';
import {
  createEvent,
  deleteEvent,
  fetchEvents,
  updateEvent,
  type EventChange,
  type HostEvent,
  type HostRsvp,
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

/** A poll that started before the create finished must not land after it and hide the new event. */
export function useCreateEvent() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createEvent,
    // The form shows the refusal under its button; no toast on top of it.
    meta: { inline: true },
    onMutate: () => client.cancelQueries({ queryKey: EVENTS_KEY }),
    onSuccess: (event) =>
      client.setQueryData<HostEvent[]>(EVENTS_KEY, (list) => [...(list ?? []), event]),
  });
}

export const useUpdateEvent = () =>
  useListMutation<HostEvent, EventChange>(EVENTS_KEY, updateEvent, (list, { id, change }) =>
    list.map((event) => (event.id === id ? { ...event, ...change } : event)),
  );

export const useDeleteEvent = () =>
  useListMutation<HostEvent, HostEvent>(EVENTS_KEY, deleteEvent, (list, { id }) =>
    list.filter((event) => event.id !== id),
  );

export const useRemoveRsvp = () =>
  useListMutation<HostEvent, HostRsvp>(EVENTS_KEY, removeRsvp, (list, { eventId, id }) =>
    list.map((event) =>
      event.id === eventId
        ? { ...event, rsvps: event.rsvps.filter((rsvp) => rsvp.id !== id) }
        : event,
    ),
  );

/** The host's answer for a guest, shown at once in place of any earlier one. */
export const useAnswerFor = () =>
  useListMutation<HostEvent, HostAnswer>(EVENTS_KEY, answerFor, (list, answer) => {
    const row = answerRow(answer);
    return list.map((event) =>
      event.id === answer.eventId
        ? { ...event, rsvps: [...event.rsvps.filter((rsvp) => rsvp.id !== row.id), row] }
        : event,
    );
  });
