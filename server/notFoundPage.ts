import { html, raw } from 'hono/html';
import { drawArt } from '../shared/art';
import { THEMES } from '../shared/themes';
import styles from './invitePage.css?inline';

const { bg, ink, accent, onAccent } = THEMES[0];

export const notFoundPage = html`<!doctype html>
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
      <title>Invite not found</title>
      <style>
        :root{--bg:${bg};--ink:${ink};--accent:${accent};--on-accent:${onAccent}}${raw(styles)}
      </style>
    </head>
    <body>
      <div class="art" aria-hidden="true">${raw(drawArt(THEMES[0]))}</div>
      <main>
        <h1>No invite here</h1>
        <p class="about">The link may be cut off, or the host deleted the event. Ask them to send it again.</p>
      </main>
    </body>
  </html>`;
