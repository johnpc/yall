import { Resvg } from '@resvg/resvg-js';
import { drawArt } from '../../shared/art';
import { THEMES } from '../../shared/themes';
import type { BannerStore } from '../../server/banners';

/** Serves the fake muse's banners: the theme's own art, drawn wide, so a banner can be seen end to end. */
export const fakeBanners: BannerStore = {
  async read(key) {
    const theme = THEMES.find((t) => key === `banners/fake-${t.id}-${key.split('-')[2]}`);
    if (!theme) return null;
    const png = new Resvg(drawArt(theme, 1280, 720), { font: { loadSystemFonts: false } }).render();
    return { body: new Uint8Array(png.asPng()), contentType: 'image/png' };
  },
};
