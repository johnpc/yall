import { createHash } from 'node:crypto';
import { html, raw } from 'hono/html';
import guestScript from 'virtual:guest-script';
import { drawArt } from '../shared/art';
import { googleCalendarUrl, mapsUrl } from '../shared/calendar';
import { countdown, longDate, timeRange } from '../shared/dates';
import type { Invite } from '../shared/invite';
import { themeFor } from '../shared/themes';
import { inviteHead } from './inviteHead';
import { replyBar, replySheet } from './replyForm';

// One exact string: any whitespace added inside the tag would change its hash and block it.
const scriptTag = raw(`<script type="module">${guestScript}</script>`);
const scriptHash = createHash('sha256').update(guestScript).digest('base64');
export const INVITE_CSP =
  `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; font-src 'self'; ` +
  `img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;

const where = (invite: Invite) =>
  invite.locationName || invite.address
    ? html`<div>
        <dt>Where</dt>
        <dd>
          ${invite.locationName || invite.address}
          ${invite.locationName && invite.address ? html`<small>${invite.address}</small>` : ''}
          <a href="${mapsUrl(invite)}">Get directions</a>
        </dd>
      </div>`
    : '';

const calendar = (invite: Invite, url: string) =>
  html`<section class="calendar" id="calendar">
    <a class="button" href="/e/${invite.slug}/calendar.ics">Add to calendar</a>
    <a class="quiet" href="${googleCalendarUrl(invite, url)}">Google Calendar</a>
    <p>The calendar file includes reminders a day before and two hours before.</p>
  </section>`;

export function renderInvitePage(invite: Invite, url: string, now: Date, appStoreId = '') {
  const over = now.getTime() > Date.parse(invite.endsAt);
  const open = !invite.canceled && !over;
  const banner = invite.canceled
    ? 'This event is canceled'
    : over
      ? 'This event has ended'
      : countdown(invite, now);
  return html`<!doctype html>
    <html lang="en">
      <head>
        ${inviteHead(invite, url, appStoreId)}
      </head>
      <body data-slug="${invite.slug}" data-version="${invite.version}">
        <div class="art" aria-hidden="true">${raw(drawArt(themeFor(invite.theme)))}</div>
        <main>
          <p class="badge">${banner}</p>
          <h1>${invite.title}</h1>
          <p class="host">${invite.hostName} invited you</p>
          <dl>
            <div>
              <dt>When</dt>
              <dd>${longDate(invite)}<small>${timeRange(invite)}</small></dd>
            </div>
            ${where(invite)}
          </dl>
          ${invite.description ? html`<p class="about">${invite.description}</p>` : ''}
          <section id="guests" aria-live="polite" hidden></section>
          ${open ? calendar(invite, url) : ''}
        </main>
        ${open ? html`${replyBar(invite.slug)}${replySheet}` : ''}
        ${scriptTag}
      </body>
    </html>`;
}
