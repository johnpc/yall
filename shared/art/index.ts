import type { Theme } from '../themes';
import { confetti, splash, supper } from './daylight';
import { campfire, porch, snow } from './evening';

const DRAWINGS: Record<string, (theme: Theme) => string> = {
  supper,
  porch,
  splash,
  confetti,
  campfire,
  snow,
};

/**
 * The theme's artwork as standalone SVG. Drawn on a 1200×480 field and cropped to
 * fill whatever box it is given, so one drawing serves the phone page, the
 * iMessage preview and the host's picker.
 */
export function drawArt(theme: Theme, width = 1200, height = 480): string {
  const draw = DRAWINGS[theme.id] ?? supper;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 480" width="${width}" height="${height}" ` +
    `preserveAspectRatio="xMidYMid slice"><rect width="1200" height="480" fill="${theme.bg}"/>${draw(theme)}</svg>`
  );
}
