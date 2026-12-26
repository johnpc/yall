import type { Invite } from './invite';

/** 20270116T190000Z */
const stamp = (iso: string): string => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, '');

const place = ({ locationName, address }: Invite): string =>
  [locationName, address].filter(Boolean).join(', ');

const escapeText = (text: string): string =>
  text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, '\\n');

/** iCalendar lines hold at most 75 octets; longer ones continue after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines = [''];
  let size = 0;
  for (const char of line) {
    const octets = encoder.encode(char).length;
    if (size + octets > 74) {
      lines.push(' ');
      size = 1;
    }
    lines[lines.length - 1] += char;
    size += octets;
  }
  return lines.join('\r\n');
}

const alarm = (trigger: string, title: string): string[] => [
  'BEGIN:VALARM',
  'ACTION:DISPLAY',
  `DESCRIPTION:${escapeText(title)}`,
  `TRIGGER:${trigger}`,
  'END:VALARM',
];

/** A calendar file with reminders a day and two hours ahead. */
export function toIcs(invite: Invite, url: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//yall//invites//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${invite.slug}@yall.jpc.io`,
    `DTSTAMP:${stamp(new Date(invite.version).toISOString())}`,
    `SEQUENCE:${Math.floor(invite.version / 1000) % 2_000_000_000}`,
    `DTSTART:${stamp(invite.startsAt)}`,
    `DTEND:${stamp(invite.endsAt)}`,
    `SUMMARY:${escapeText(invite.title)}`,
    `LOCATION:${escapeText(place(invite))}`,
    `DESCRIPTION:${escapeText([invite.description, invite.callLink, url].filter(Boolean).join('\n\n'))}`,
    `URL:${url}`,
    `STATUS:${invite.canceled ? 'CANCELLED' : 'CONFIRMED'}`,
    ...alarm('-P1D', invite.title),
    ...alarm('-PT2H', invite.title),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

export function googleCalendarUrl(invite: Invite, url: string): string {
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: invite.title,
    dates: `${stamp(invite.startsAt)}/${stamp(invite.endsAt)}`,
    details: [invite.description, invite.callLink, url].filter(Boolean).join('\n\n'),
    location: place(invite),
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

export const mapsUrl = (invite: Invite): string =>
  `https://maps.apple.com/?${new URLSearchParams({ q: place(invite) })}`;
