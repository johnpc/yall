import { describe, expect, it } from 'vitest';
import type { Rsvp } from './invite';
import { coming, replyOf, rosterStatus, standing, untexted, waitingOn } from './roster';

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
    const list = [ana, ben, cy];
    expect(replyOf(ana, list, replies)?.status).toBe('going');
    expect(rosterStatus(ben, list, replies)).toBe('maybe');
    expect(rosterStatus(cy, list, replies)).toBe('none');
  });

  it('never lets one link-bound reply stand in for a namesake', () => {
    const replies = [reply('Ben Osei', 'going', 'someoneelse1')];
    expect(rosterStatus(ben, [ana, ben], replies)).toBe('none');
  });

  it('takes the latest reply under a name', () => {
    const replies = [reply('Ben Osei', 'going'), reply('Ben Osei', 'no')];
    expect(rosterStatus(ben, [ben], replies)).toBe('no');
  });

  it('counts a guest someone else answered for, and says who', () => {
    const katharine = { ...ana, id: 'keykat000001', name: 'Katharine Greene' };
    const shai = { ...ben, id: 'keyshai00001', name: 'Shai Madjar' };
    const brings = { ...reply('Katharine Greene', 'going'), partySize: 2, guests: ['Shai 🥄'] };
    const list = [katharine, shai];
    expect(standing(shai, list, [brings])).toEqual({ status: 'going', via: 'Katharine Greene' });
    expect(waitingOn(list, [brings])).toEqual([]);
    expect(coming(list, [brings]).map((g) => g.name)).toEqual(['Katharine Greene', 'Shai Madjar']);
  });

  it('never guesses between two guests a first name could mean', () => {
    const anaB = { ...cy, id: 'keyana000002', name: 'Ana Bell' };
    const brings = { ...reply('Ben Osei', 'going'), partySize: 2, guests: ['Ana'] };
    expect(standing(ana, [ana, anaB, ben], [brings]).status).toBe('none');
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
