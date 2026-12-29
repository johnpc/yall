import { WIDE } from '../lib/useWide';

/** Which screen component tests run on. A phone unless a test asks for a wide one. */
export const screen = { wide: false };

/** Stands in for the browser's matchMedia: only the layout breakpoint can match, and only when wide. */
export function matchMediaStandIn(query: string): MediaQueryList {
  return Object.assign(new EventTarget(), {
    get matches() {
      return query === WIDE && screen.wide;
    },
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
  }) as MediaQueryList;
}

/** Makes the layout breakpoint match for the rest of the test, as on an iPad or a computer. */
export function wideScreen() {
  screen.wide = true;
}
