import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { drawArt } from '../shared/art';
import { shortDateTime } from '../shared/dates';
import type { Invite } from '../shared/invite';
import { themeFor } from '../shared/themes';
import type { Banner } from './banners';
import { fonts } from './previewFonts';

const PREVIEW_SIZE = { width: 1200, height: 630 } as const;

function titleSize(title: string): number {
  if (title.length <= 16) return 132;
  if (title.length <= 32) return 92;
  return title.length <= 50 ? 76 : 60;
}

const dataUrl = (type: string, bytes: Uint8Array | string): string =>
  `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;

function Poster({ invite, banner }: { invite: Invite; banner: Banner | null }) {
  const theme = themeFor(invite.theme);
  const art = banner
    ? dataUrl(banner.contentType, banner.body)
    : dataUrl('image/svg+xml', drawArt(theme, 1200, 310));
  const line = invite.canceled ? 'Canceled' : shortDateTime(invite);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        background: theme.bg,
        color: theme.ink,
      }}
    >
      <img src={art} width={1200} height={310} style={{ objectFit: 'cover' }} />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          justifyContent: 'space-between',
          padding: '24px 56px 40px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontFamily: 'Display',
            fontSize: titleSize(invite.title),
            lineHeight: 0.98,
            letterSpacing: '-0.02em',
          }}
        >
          {invite.title}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontFamily: 'Body',
            fontSize: 34,
          }}
        >
          <div style={{ display: 'flex' }}>{`${invite.hostName} invited you`}</div>
          <div
            style={{
              display: 'flex',
              background: theme.accent,
              color: theme.onAccent,
              padding: '12px 26px',
              borderRadius: 14,
            }}
          >
            {line}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The picture iMessage shows above the link. */
export async function renderPreviewImage(
  invite: Invite,
  banner: Banner | null = null,
): Promise<Uint8Array<ArrayBuffer>> {
  const svg = await satori(<Poster invite={invite} banner={banner} />, { ...PREVIEW_SIZE, fonts });
  return new Uint8Array(new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng());
}
