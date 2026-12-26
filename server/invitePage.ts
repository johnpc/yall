import { createHash } from 'node:crypto';
import { html, raw } from 'hono/html';
import guestScript from 'virtual:guest-script';
import { drawArt } from '../shared/art';
import { googleCalendarUrl, mapsUrl } from '../shared/calendar';
import { isWebAddress, linkLabel, splitLinks } from '../shared/links';
import { longDate, timeRange } from '../shared/dates';
import type { Invite } from '../shared/invite';
import { describePhase, eventPhase, isOpen } from '../shared/phase';
import { themeFor } from '../shared/themes';
import { inviteHead } from './inviteHead';
import { replyBar, replySheet } from './replyForm';

// One exact string: any whitespace added inside the tag would change its hash and block it.
const scriptTag = raw(`<script type="module">${guestScript}</script>`);
const scriptHash = createHash('sha256').update(guestScript).digest('base64');
export const INVITE_CSP =
  `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'unsafe-inline'; font-src 'self'; ` +
  `img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`;

const link = (url: string, label = linkLabel(url)) =>
  html`<a href="${url}" target="_blank" rel="noopener">${label}</a>`;

/** Text with its web addresses made tappable. */
const linked = (text: string) =>
  splitLinks(text).map((part) => ('url' in part ? link(part.url) : html`${part.text}`));

/** Where to go, and how to join from afar; directions only while there's somewhere to go. */
const where = (invite: Invite, open: boolean) => {
  const place = invite.locationName || invite.address;
  if (!place && !invite.callLink) return '';
  return html`<div>
    <dt>Where</dt>
    <dd>
      ${place}
      ${invite.locationName && invite.address ? html`<small>${invite.address}</small>` : ''}
      ${open && place ? html`<a href="${mapsUrl(invite)}">Get directions</a>` : ''}
      ${
        open && invite.callLink
          ? html`<small>${link(invite.callLink, `Join at ${linkLabel(invite.callLink)}`)}</small>`
          : ''
      }
    </dd>
  </div>`;
};

const calendar = (invite: Invite, url: string) =>
  html`<section class="calendar" id="calendar">
    <a class="button" href="/e/${invite.slug}/calendar.ics">Add to calendar</a>
    <a class="quiet" href="${googleCalendarUrl(invite, url)}">Google Calendar</a>
    <p>The calendar file includes reminders a day before and two hours before.</p>
  </section>`;

/** What the host left for guests once it's over. The script fills it from live data too. */
const after = (invite: Invite, over: boolean) => {
  const href = isWebAddress(invite.afterLink) ? invite.afterLink : '';
  const shown = over && (invite.afterNote || href);
  return html`<section class="after" id="after" ${raw(shown ? '' : 'hidden')}>
    <h2>After the party</h2>
    <p id="after-note">${invite.afterNote}</p>
    <a class="button" id="after-link" href="${href}" target="_blank" rel="noopener" ${raw(href ? '' : 'hidden')}>${href ? linkLabel(href) : ''}</a>
  </section>`;
};

export function renderInvitePage(invite: Invite, url: string, now: Date, appStoreId = '') {
  // The script re-derives this from live data, so a cached page can't keep taking replies.
  const phase = eventPhase(invite, now);
  const open = isOpen(phase);
  return html`<!doctype html>
    <html lang="en">
      <head>
        ${inviteHead(invite, url, appStoreId)}
      </head>
      <body data-slug="${invite.slug}" data-version="${invite.version}">
        <div class="art" aria-hidden="true">
          ${invite.banner ? html`<img src="${invite.banner}" alt="" />` : raw(drawArt(themeFor(invite.theme)))}
        </div>
        <main>
          <p class="badge" id="badge">${describePhase(invite, now)}</p>
          <h1>${invite.title}</h1>
          <p class="host">${invite.hostName} invited you</p>
          <dl>
            <div>
              <dt>When</dt>
              <dd>${longDate(invite)}<small>${timeRange(invite)}</small></dd>
            </div>
            ${where(invite, open)}
          </dl>
          ${invite.description ? html`<p class="about">${linked(invite.description)}</p>` : ''}
          <section id="guests" aria-live="polite" hidden></section>
          ${after(invite, phase === 'over')}
          ${open ? calendar(invite, url) : ''}
        </main>
        ${open ? html`${replyBar(invite.slug)}${replySheet}` : ''}
        ${scriptTag}
      </body>
    </html>`;
}
