import { html, raw } from 'hono/html';
import { shortDateTime } from '../shared/dates';
import type { Invite } from '../shared/invite';
import { themeFor, type Theme } from '../shared/themes';
import styles from './invitePage.css?inline';

/** The theme's colours; in the dark, the ground dims towards black and the ink goes pale. */
const palette = (theme: Theme): string =>
  `:root{--bg:${theme.bg};--ink:${theme.ink};--accent:${theme.accent};--on-accent:${theme.onAccent}}` +
  `@media (prefers-color-scheme:dark){:root{--bg:color-mix(in oklab,${theme.bg} 24%,#121114);--ink:#f3eee7}}`;

const previewText = (invite: Invite): string =>
  [invite.canceled ? 'Canceled' : shortDateTime(invite), invite.locationName]
    .filter(Boolean)
    .join(' · ');

/** Title, link-preview tags, styles: everything a browser or iMessage reads first. */
export const inviteHead = (invite: Invite, url: string, appStoreId: string) =>
  html` <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
    <title>${invite.title}</title>
    <meta name="description" content="${previewText(invite)}" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="${themeFor(invite.theme).bg}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="yall" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${invite.title}" />
    <meta property="og:description" content="${previewText(invite)}" />
    <meta
      property="og:image"
      content="${new URL(`/og/${invite.slug}/${invite.version}.png`, url).href}"
    />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    ${appStoreId ? html`<meta name="apple-itunes-app" content="app-id=${appStoreId}, app-clip-bundle-id=com.johncorser.yall.Clip, app-clip-display=card" />` : ''}
    <link rel="icon" href="/favicon.svg" />
    <link rel="preload" href="/fonts/bricolage-800.woff2" as="font" type="font/woff2" crossorigin />
    <style>
      ${raw(palette(themeFor(invite.theme)) + styles)}
    </style>`;
