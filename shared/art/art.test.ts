import { describe, expect, it } from 'vitest';
import { THEMES, themeFor } from '../themes';
import { drawArt } from './index';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light = 0, dark = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

describe.each(THEMES)('$label', (theme) => {
  it('draws the same well-formed picture every time', () => {
    const svg = drawArt(theme);
    expect(drawArt(theme)).toBe(svg);
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(
      new DOMParser().parseFromString(svg, 'image/svg+xml').querySelector('parsererror'),
    ).toBeNull();
  });

  it('keeps text readable (WCAG AA)', () => {
    expect(contrast(theme.bg, theme.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.accent, theme.onAccent)).toBeGreaterThanOrEqual(4.5);
  });
});

it('falls back for an unknown theme', () => {
  expect(themeFor('nope')).toBe(THEMES[0]);
  expect(drawArt({ ...THEMES[0], id: 'nope' })).toBe(drawArt(THEMES[0]));
});
