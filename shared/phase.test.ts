import { describe, expect, it } from 'vitest';
import { describePhase, eventPhase, isOpen, timing } from './phase';
import { sampleInvite } from './testing/sampleInvite';

const invite = sampleInvite();
const before = new Date('2027-01-11T12:00:00Z');
const during = new Date('2027-01-17T01:00:00Z');
const after = new Date('2027-01-17T04:00:00Z');

describe('an event’s phase', () => {
  it('follows the clock', () => {
    expect(timing(invite, before)).toBe('upcoming');
    expect(timing(invite, during)).toBe('happening');
    expect(timing(invite, after)).toBe('over');
    expect(timing(invite, new Date(invite.startsAt))).toBe('happening');
    expect(timing(invite, new Date(invite.endsAt))).toBe('happening');
  });

  it('is canceled whatever the clock says', () => {
    const canceled = { ...invite, canceled: true };
    expect(eventPhase(canceled, before)).toBe('canceled');
    expect(eventPhase(canceled, after)).toBe('canceled');
    expect(eventPhase(invite, before)).toBe('upcoming');
  });

  it('takes replies only while upcoming or under way', () => {
    expect(isOpen('upcoming')).toBe(true);
    expect(isOpen('happening')).toBe(true);
    expect(isOpen('over')).toBe(false);
    expect(isOpen('canceled')).toBe(false);
  });

  it.each([
    [invite, before, 'In 5 days'],
    [invite, during, 'Happening now'],
    [invite, after, 'This event has ended'],
    [{ ...invite, canceled: true }, before, 'This event is canceled'],
  ])('describes it for the invite', (event, now, text) => {
    expect(describePhase(event, now)).toBe(text);
  });
});
