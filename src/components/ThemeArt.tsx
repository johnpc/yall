import { useMemo } from 'react';
import { drawArt } from '../../shared/art';
import { themeFor } from '../../shared/themes';
import './ThemeArt.css';

/** A theme's artwork, cropped to fill its box. Decorative. */
export function ThemeArt({ theme }: { theme: string }) {
  // Our own generated drawing, never user input.
  const svg = useMemo(() => ({ __html: drawArt(themeFor(theme)) }), [theme]);
  return <div className="theme-art" aria-hidden="true" dangerouslySetInnerHTML={svg} />;
}
