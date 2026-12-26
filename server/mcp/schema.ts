import * as z from 'zod';
import { THEMES } from '../../shared/themes';
import { isTimeZone } from '../../shared/zonedTime';

const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const isLocal = (value: string) => LOCAL.test(value) && !Number.isNaN(Date.parse(`${value}Z`));
const localTime = z
  .string()
  .refine(isLocal, 'Use local time without an offset, like 2027-01-16T19:00');

const optional = {
  ends_at: localTime
    .optional()
    .describe(
      'Local end time. Defaults to three hours after the start, or keeps the length when only the start moves.',
    ),
  description: z
    .string()
    .max(1000)
    .optional()
    .describe(
      'The blurb guests read, in the host’s voice. Plain text; web addresses become links. Leave time and place out: the invite shows them.',
    ),
  place: z
    .string()
    .max(100)
    .optional()
    .describe('Name of the place, like "Our place" or "Gallup Park".'),
  address: z.string().max(200).optional().describe('Street address, for directions.'),
  call_link: z
    .string()
    .max(500)
    .regex(/^https?:\/\/\S+$/)
    .optional()
    .describe('Video call link, if people can join from afar.'),
  look: z
    .enum(THEMES.map(({ id }) => id))
    .optional()
    .describe(
      'Artwork and colours: supper (dinner table), porch (string lights), splash (sun and water), confetti (party), campfire (night fire), snow (winter).',
    ),
  hosted_by: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .optional()
    .describe('Who guests see as the host. Defaults to the account’s name.'),
  show_guest_list: z
    .boolean()
    .optional()
    .describe('Whether guests can see who’s going. On by default.'),
};
const title = z.string().trim().min(1).max(80).describe('Short event name, like "Sunday supper".');
const startsAt = localTime.describe(
  'Start, as clocks at the event read it, without an offset: 2027-01-16T19:00.',
);
const timeZone = z
  .string()
  .refine(isTimeZone, 'Use an IANA time zone, like America/Detroit')
  .describe('IANA time zone of the event, like America/Detroit. Ask if you don’t know it.');

export const NewEvent = z.object({ title, starts_at: startsAt, time_zone: timeZone, ...optional });
export const EventId = z.object({
  event_id: z.string().describe('The event’s id, from create_event or list_events.'),
});
export const EventChange = EventId.extend({
  title: title.optional(),
  starts_at: startsAt.optional(),
  time_zone: timeZone.optional(),
  ...optional,
});

export type NewEventInput = z.infer<typeof NewEvent>;
