import type { HostEvent, HostRsvp } from '../features/events/eventsApi';

export const sampleRsvp = (change: Partial<HostRsvp> = {}): HostRsvp => ({
  id: 'rsvp-1',
  eventId: 'event-1',
  name: 'Ana Ruiz',
  status: 'going',
  partySize: 2,
  note: 'Bringing salad',
  guests: [],
  createdAt: '2026-12-20T00:00:00Z',
  updatedAt: '2026-12-20T00:00:00Z',
  ...change,
});

/** Saturday, January 16 2027, 7 to 10 PM in Detroit. */
export const sampleEvent = (change: Partial<HostEvent> = {}): HostEvent => ({
  id: 'event-1',
  title: 'Sunday supper',
  hostName: 'June Park',
  description: '',
  locationName: 'Our place',
  address: '',
  callLink: '',
  bannerKey: '',
  afterNote: '',
  afterLink: '',
  startsAt: '2027-01-17T00:00:00.000Z',
  endsAt: '2027-01-17T03:00:00.000Z',
  timeZone: 'America/Detroit',
  theme: 'supper',
  showGuestList: true,
  canceled: false,
  rsvps: [sampleRsvp()],
  ...change,
});
