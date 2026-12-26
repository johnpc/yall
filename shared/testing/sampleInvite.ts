import type { Invite } from '../invite';

/** Saturday, January 16 2027, 7 to 10 PM in Detroit. */
export const sampleInvite = (change: Partial<Invite> = {}): Invite => ({
  slug: 'abc123def456',
  title: 'Sunday supper',
  hostName: 'June Park',
  description: 'Bring a chair.',
  locationName: 'Our place',
  address: '418 Fountain St, Ann Arbor',
  callLink: '',
  startsAt: '2027-01-17T00:00:00Z',
  endsAt: '2027-01-17T03:00:00Z',
  timeZone: 'America/Detroit',
  theme: 'supper',
  banner: '',
  afterNote: '',
  afterLink: '',
  canceled: false,
  version: 1798000000000,
  showGuestList: true,
  goingCount: 3,
  guests: ['Ana Ruiz', 'Ben Osei'],
  maybes: [],
  invited: [],
  ...change,
});
