import type { HostEvent, HostRsvp } from '../features/events/eventsApi';

export const sampleRsvp = (change: Partial<HostRsvp> = {}): HostRsvp => ({
  id: 'rsvp-1',
  name: 'Ana Ruiz',
  status: 'going',
  party_size: 2,
  note: 'Bringing salad',
  created_at: '2026-12-20T00:00:00Z',
  ...change,
});

/** Saturday, January 16 2027, 7 to 10 PM in Detroit. */
export const sampleEvent = (change: Partial<HostEvent> = {}): HostEvent => ({
  id: 'event-1',
  slug: 'abc123def456',
  owner_id: 'host-1',
  title: 'Sunday supper',
  host_name: 'June Park',
  description: '',
  location_name: 'Our place',
  address: '',
  starts_at: '2027-01-17T00:00:00.000Z',
  ends_at: '2027-01-17T03:00:00.000Z',
  time_zone: 'America/Detroit',
  theme: 'supper',
  show_guest_list: true,
  canceled: false,
  created_at: '2026-12-20T00:00:00Z',
  updated_at: '2026-12-20T00:00:00Z',
  rsvps: [sampleRsvp()],
  ...change,
});
