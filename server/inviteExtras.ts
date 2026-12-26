import { html } from 'hono/html';
import { googleCalendarUrl } from '../shared/calendar';
import type { Invite } from '../shared/invite';

/** Saving the date, with reminders. */
export const calendar = (invite: Invite, url: string) =>
  html`<section class="calendar" id="calendar">
    <a class="button" href="/e/${invite.slug}/calendar.ics">Add to calendar</a>
    <a class="quiet" href="${googleCalendarUrl(invite, url)}">Google Calendar</a>
    <p>The calendar file includes reminders a day before and two hours before.</p>
  </section>`;

/** Passing the invite on. The script shows it, because sharing needs one. */
export const friends = html`<section class="friends" id="friends" hidden>
  <button class="button" type="button" id="invite-friend">Invite a friend</button>
  <p id="friend-state" aria-live="polite">They can reply for themselves, no app needed.</p>
</section>`;
