import { describe, expect, it } from 'vitest';
import { googleCalendarUrl, mapsUrl, toIcs } from './calendar';
import { sampleInvite } from './testing/sampleInvite';

const URL_ = 'https://yall.jpc.io/e/abc123def456';

describe('toIcs', () => {
  it('writes the event with both reminders', () => {
    const ics = toIcs(sampleInvite(), URL_);
    expect(ics).toContain('DTSTART:20270117T000000Z\r\nDTEND:20270117T030000Z');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('TRIGGER:-PT2H');
    expect(ics).toContain('STATUS:CONFIRMED');
  });

  it('escapes text so a title can’t add calendar fields', () => {
    const ics = toIcs(
      sampleInvite({ title: 'Supper; bring, wine\nATTENDEE:x \\ y', description: '' }),
      URL_,
    );
    expect(ics).toContain('SUMMARY:Supper\\; bring\\, wine\\nATTENDEE:x \\\\ y');
    expect(ics).not.toMatch(/^ATTENDEE/m);
  });

  it('folds long lines to 75 octets without splitting characters', () => {
    const description = 'Dumplings 🥟 '.repeat(20).trim();
    const ics = toIcs(sampleInvite({ description }), URL_);
    for (const line of ics.split('\r\n'))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(ics.replaceAll('\r\n ', '')).toContain(description);
  });

  it('marks a canceled event', () => {
    expect(toIcs(sampleInvite({ canceled: true }), URL_)).toContain('STATUS:CANCELLED');
  });
});

it('links to Google Calendar and Maps', () => {
  const google = new URL(googleCalendarUrl(sampleInvite(), URL_)).searchParams;
  expect(google.get('dates')).toBe('20270117T000000Z/20270117T030000Z');
  expect(google.get('details')).toBe(`Bring a chair.\n\n${URL_}`);
  expect(new URL(mapsUrl(sampleInvite())).searchParams.get('q')).toBe(
    'Our place, 418 Fountain St, Ann Arbor',
  );
});
