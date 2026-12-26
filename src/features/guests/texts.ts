import { shortDateTime } from '../../../shared/dates';
import type { Invited } from '../../../shared/roster';
import { smsLink, texterFor } from '../../../shared/sms';
import { inviteLink } from '../../lib/inviteLink';
import type { HostEvent } from '../events/eventsApi';

/** This guest's own link: opening it fills in their name and ties their reply to the list. */
const personalLink = (event: HostEvent, guest: Invited): string =>
  `${inviteLink(event.id)}?g=${guest.id}`;

const when = (event: HostEvent) =>
  shortDateTime({ startsAt: event.startsAt, endsAt: event.endsAt, timeZone: event.timeZone });

/** What the host's texts say. Short, with the link last so Messages previews it. */
export const MESSAGES = {
  invite: (event: HostEvent, guest: Invited) =>
    `You’re invited to ${event.title}, ${when(event)}. Can you make it? ${personalLink(event, guest)}`,
  nudge: (event: HostEvent) =>
    `Can you make it to ${event.title} on ${when(event)}? Let me know here: ${inviteLink(event.id)}`,
  reminder: (event: HostEvent) =>
    `Reminder: ${event.title} is ${when(event)}${event.locationName ? ` at ${event.locationName}` : ''}. ${inviteLink(event.id)}`,
};

const texter = () => texterFor(navigator.userAgent);

/** A Messages link to one guest, or '' on a computer. */
export const textOne = (event: HostEvent, guest: Invited): string =>
  smsLink([guest.phone], MESSAGES.invite(event, guest), texter());

/** One group text to several guests, or '' on a computer or with no one to text. */
export const textMany = (guests: Invited[], body: string): string =>
  smsLink(
    guests.map((guest) => guest.phone),
    body,
    texter(),
  );
