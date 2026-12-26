import { describe, expect, it } from 'vitest';
import type { Rsvp } from './invite';
import { coming, replyOf, rosterStatus, untexted, waitingOn } from './roster';

const reply = (
  name: string,
  status: Rsvp['status'],
  guestId?: string,
): Rsvp & { guestId?: string } => ({
  name,
  status,
  partySize: 1,
  note: '',
  guests: [],
  ...(guestId ? { guestId } : {}),
});
const ana = { id: 'keyana000001', name: 'Ana Ruiz', phone: '555', textedAt: null };
const ben = { id: 'keyben000001', name: 'Ben Osei', phone: '556', textedAt: null };
const cy = { id: 'keycy0000001', name: 'Cy Park', phone: '557', textedAt: null };

describe('the guest list', () => {
  it('matches a reply by personal link first, then by name', () => {
    const replies = [reply('A. Ruiz', 'going', 'keyana000001'), reply('ben osei', 'maybe')];
    expect(replyOf(ana, replies)?.status).toBe('going');
    expect(rosterStatus(ben, replies)).toBe('maybe');
    expect(rosterStatus(cy, replies)).toBe('none');
  });

  it('never lets one link-bound reply stand in for a namesake', () => {
    const replies = [reply('Ben Osei', 'going', 'someoneelse1')];
    expect(rosterStatus(ben, replies)).toBe('none');
  });

  it('knows who to nudge and who to remind', () => {
    const replies = [reply('Ana Ruiz', 'going'), reply('Cy Park', 'no')];
    expect(waitingOn([ana, ben, cy], replies).map((g) => g.name)).toEqual(['Ben Osei']);
    expect(coming([ana, ben, cy], replies).map((g) => g.name)).toEqual(['Ana Ruiz']);
  });

  it('knows who the invite still has to go out to', () => {
    const texted = { ...ben, textedAt: '2026-12-26T12:00:00Z' };
    const unreachable = { ...cy, id: 'keydee000001', name: 'Dee Lin', phone: 'ask Cy' };
    const left = untexted([ana, texted, cy, unreachable], [reply('Ana Ruiz', 'going')]);
    expect(left.map((g) => g.name)).toEqual(['Cy Park']);
  });
});
