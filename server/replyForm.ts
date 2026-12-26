import { html } from 'hono/html';
import { MAX_PARTY } from '../shared/invite';

const sizes = Array.from({ length: MAX_PARTY }, (_, index) => index + 1);

export const replyBar = (slug: string) =>
  html`<div class="bar" id="bar">
    <p id="reply-state" role="status">Can you make it?</p>
    <a id="save-date" href="/e/${slug}/calendar.ics" hidden>Add to calendar</a>
    <div class="choices">
      <button type="button" data-status="going">Going</button>
      <button type="button" data-status="maybe">Maybe</button>
      <button type="button" data-status="no">Can’t go</button>
    </div>
  </div>`;

export const replySheet = html`<dialog id="sheet" aria-labelledby="sheet-title">
  <form id="reply-form">
    <h2 id="sheet-title">You’re going</h2>
    <label>Your name <input name="name" autocomplete="name" maxlength="60" required /></label>
    <div id="party">
      <label>
        How many of you?
        <select name="partySize">
          ${sizes.map((size) => html`<option value="${size}">${size === 1 ? 'Just me' : size}</option>`)}
        </select>
      </label>
      <fieldset id="companions" hidden>
        <legend>Who’s coming with you? <small>(optional)</small></legend>
        <div id="companion-names"></div>
        <button class="quiet small" type="button" id="pick-contacts" hidden>Pick from contacts</button>
      </fieldset>
    </div>
    <label>
      Note to the host (optional)
      <textarea name="note" rows="2" maxlength="280"></textarea>
    </label>
    <p id="reply-error" role="alert"></p>
    <button class="button" id="send">Send reply</button>
    <button class="quiet" type="button" id="close-sheet">Not yet</button>
  </form>
</dialog>`;
