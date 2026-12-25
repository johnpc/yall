import type { Theme } from '../themes';
import { repeat, seeded } from './random';

/** Strings of bulbs looped across a porch at dusk. */
export function porch({ ink, accent, pop }: Theme): string {
  const strand = (y: number, sag: number, phase: number) => {
    const spans = [-100, 300, 700, 1100];
    const wire = spans
      .map(
        (x) =>
          `<path d="M${x + phase} ${y}q200 ${sag} 400 0" fill="none" stroke="${ink}" stroke-width="4"/>`,
      )
      .join('');
    const bulb = (x: number, t: number) => {
      const cx = x + phase + 400 * t;
      const cy = y + 2 * t * (1 - t) * sag;
      return (
        `<circle cx="${cx}" cy="${cy + 32}" r="46" fill="${accent}" opacity=".16"/>` +
        `<rect x="${cx - 7}" y="${cy - 2}" width="14" height="16" rx="3" fill="${ink}"/><circle cx="${cx}" cy="${cy + 32}" r="20" fill="${accent}"/>`
      );
    };
    return (
      wire + spans.map((x) => [0.12, 0.37, 0.63, 0.88].map((t) => bulb(x, t)).join('')).join('')
    );
  };
  const leaf = (i: number) =>
    `<path transform="translate(${i * 64 - 20} 480) rotate(${(i % 5) * 14 - 28})" fill="${pop}" d="M0 20Q-34 -60 0 -${110 + (i % 3) * 34}Q34 -60 0 20Z"/>`;
  return strand(30, 210, -60) + strand(120, 260, 130) + repeat(20, leaf);
}

const pine = (x: number, y: number, size: number, fill: string) =>
  [0, 0.32, 0.64]
    .map((step) => {
      const half = size * (0.26 + step * 0.3);
      const top = y - size + size * step * 0.8;
      return `<path fill="${fill}" d="M${x} ${top}L${x + half} ${top + size * 0.52}H${x - half}Z"/>`;
    })
    .join('');

/** A fire in a clearing, pines and stars behind it. */
export function campfire({ ink, accent, pop }: Theme): string {
  const next = seeded(5);
  const star = () =>
    `<circle cx="${Math.round(next() * 1200)}" cy="${Math.round(next() * 260)}" r="${(1.5 + next() * 3).toFixed(1)}" fill="${ink}"/>`;
  const trees = [-10, 110, 235, 345, 850, 960, 1085, 1200]
    .map((x, i) => pine(x, 470, 300 + (i % 3) * 60, i % 2 ? pop : '#2e2b48'))
    .join('');
  const flame = (scale: number, fill: string) =>
    `<path transform="translate(600 440) scale(${scale})" fill="${fill}" d="M0 0C-90 0 -112 -76 -70 -136C-62 -108 -46 -98 -34 -100C-60 -170 -14 -224 22 -262C16 -204 88 -168 90 -88C92 -34 56 0 0 0Z"/>`;
  const log = (turn: number) =>
    `<rect x="480" y="432" width="240" height="26" rx="13" fill="#7a4a2b" transform="rotate(${turn} 600 445)"/>`;
  return (
    repeat(60, star) +
    trees +
    `<circle cx="600" cy="350" r="230" fill="${accent}" opacity=".14"/>` +
    flame(1.15, accent) +
    flame(0.7, '#ffd36b') +
    log(9) +
    log(-9)
  );
}

/** Big paper snowflakes over soft hills. */
export function snow({ ink, accent, pop }: Theme): string {
  const next = seeded(23);
  const flake = (x: number, y: number, r: number, stroke: string) =>
    `<g transform="translate(${x} ${y}) scale(${r / 100})" stroke="${stroke}" stroke-width="13" stroke-linecap="round" fill="none">` +
    repeat(
      6,
      (i) =>
        `<path transform="rotate(${i * 60})" d="M0 0V-100M0 -58L-27 -84M0 -58L27 -84M0 -30L-19 -48M0 -30L19 -48"/>`,
    ) +
    '</g>';
  const dot = () =>
    `<circle cx="${Math.round(next() * 1200)}" cy="${Math.round(next() * 400)}" r="${Math.round(4 + next() * 7)}" fill="#fff"/>`;
  return (
    repeat(50, dot) +
    flake(300, 150, 105, '#ffffff') +
    flake(610, 210, 140, accent) +
    flake(900, 130, 95, '#ffffff') +
    flake(1090, 290, 80, ink) +
    flake(110, 300, 72, ink) +
    `<path fill="${pop}" d="M0 420Q300 330 620 410T1200 380V480H0Z"/><path fill="#fff" d="M0 455Q380 385 720 445T1200 430V480H0Z"/>`
  );
}
