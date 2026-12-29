import { useSyncExternalStore } from 'react';

/** The layout's one breakpoint: iPad portrait and up (see `theme/variables.css`, `EventPage.css`). */
export const WIDE = '(min-width: 48rem)';

const subscribe = (onChange: () => void) => {
  const media = matchMedia(WIDE);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const isWide = () => matchMedia(WIDE).matches;

/** Whether the screen is wide enough for the two-column layout; follows the window as it resizes. */
export function useWide() {
  return useSyncExternalStore(subscribe, isWide, () => false);
}
