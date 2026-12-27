import { useState } from 'react';
import type { HostEvent } from '../events/eventsApi';
import { filterRows, guestRows, type RowFilter } from './rows';
import { useGuests } from './useGuests';

/** The event's guest list as rows, in order, and which of them the host is looking at. */
export function useGuestRows(event: HostEvent) {
  const { guests } = useGuests(event.id);
  const [filter, setFilter] = useState<RowFilter>('all');
  const rows = guestRows(guests, event.rsvps);
  return { rows, shown: filterRows(rows, filter), filter, setFilter };
}
