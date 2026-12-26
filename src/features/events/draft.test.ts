import { describe, expect, it } from 'vitest';
import { sampleEvent } from '../../testing/sampleEvent';
import { detailsFrom, draftFrom, draftProblem, moveStart, newDraft } from './draft';

const draft = { ...newDraft('June', new Date(2027, 0, 13, 9)), title: 'Supper' };

describe('a new draft', () => {
  it('starts next Saturday at 7 for three hours', () => {
    expect(draft).toMatchObject({
      hostName: 'June',
      starts: '2027-01-16T19:00',
      ends: '2027-01-16T22:00',
    });
    expect(newDraft('June', new Date(2027, 0, 16, 9)).starts).toBe('2027-01-23T19:00');
  });
});

describe('moveStart', () => {
  it('keeps the event’s length', () => {
    expect(moveStart(draft, '2027-02-01T12:30')).toMatchObject({
      starts: '2027-02-01T12:30',
      ends: '2027-02-01T15:30',
    });
  });
  it('repairs an end that was before the start', () => {
    expect(moveStart({ ...draft, ends: '2020-01-01T00:00' }, '2027-02-01T12:00').ends).toBe(
      '2027-02-01T15:00',
    );
  });
  it('leaves the end alone while the start is cleared', () => {
    expect(moveStart(draft, '')).toEqual({ ...draft, starts: '' });
  });
});

it.each([
  [{}, ''],
  [{ title: ' ' }, 'Give your event a name.'],
  [{ hostName: '' }, 'Add who’s hosting.'],
  [{ starts: '' }, 'Pick a start and end time.'],
  [{ ends: draft.starts }, 'The end needs to be after the start.'],
  [{ callLink: 'meet.jpc.io/party' }, 'The call link needs to start with https://'],
  [{ callLink: ' https://meet.jpc.io/party ' }, ''],
])('checks the draft: %o', (change, problem) => {
  expect(draftProblem({ ...draft, ...change })).toBe(problem);
});

describe('detailsFrom', () => {
  it('uses the device’s zone for new events', () => {
    expect(detailsFrom(draft)).toMatchObject({
      title: 'Supper',
      startsAt: '2027-01-17T00:00:00.000Z',
      timeZone: 'America/Detroit',
    });
  });
  it('keeps the event’s zone until its times change', () => {
    const event = sampleEvent({ timeZone: 'Asia/Tokyo' });
    expect(detailsFrom({ ...draftFrom(event), title: 'New name' }, event).timeZone).toBe(
      'Asia/Tokyo',
    );
    expect(detailsFrom({ ...draftFrom(event), ends: '2027-01-16T23:00' }, event).timeZone).toBe(
      'America/Detroit',
    );
  });
});
