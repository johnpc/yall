import type { Theme } from '../themes';
import { repeat, seeded } from './random';

/** A table seen from above: plates, a lemon, forks. */
export function supper({ ink, accent, pop }: Theme): string {
  const plate = (x: number, y: number, r: number) =>
    `<circle cx="${x + 10}" cy="${y + 14}" r="${r}" fill="${pop}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/>` +
    `<circle cx="${x}" cy="${y}" r="${r * 0.68}" fill="none" stroke="${pop}" stroke-width="5"/>`;
  const lemon = (x: number, y: number, r: number) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${accent}"/><circle cx="${x}" cy="${y}" r="${r * 0.82}" fill="${ink}"/>` +
    repeat(
      8,
      (i) =>
        `<path transform="rotate(${i * 45} ${x} ${y})" fill="${accent}" d="M${x} ${y - 5}L${x - r * 0.26} ${y - r * 0.7}Q${x} ${y - r * 0.86} ${x + r * 0.26} ${y - r * 0.7}Z"/>`,
    );
  const fork = (x: number, y: number, turn: number) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})" fill="${accent}"><rect x="-6" y="0" width="12" height="190" rx="6"/>` +
    `<path d="M-26 -90h10v62h11v-62h10v62h11v-62h10v74q0 26 -26 26t-26 -26z"/></g>`;
  return (
    plate(330, 170, 150) +
    lemon(330, 170, 62) +
    plate(860, 240, 150) +
    lemon(826, 214, 62) +
    lemon(916, 292, 40) +
    plate(1130, 40, 110) +
    plate(50, 440, 120) +
    fork(585, 190, 14) +
    lemon(610, 20, 50) +
    fork(1095, 270, -20)
  );
}

/** Low sun over layered water. */
export function splash({ ink, accent, pop }: Theme): string {
  const ray = (i: number) =>
    `<path transform="rotate(${i * 20} 600 250)" fill="${accent}" d="M586 30L600 -190L614 30Z"/>`;
  const wave = (y: number, fill: string, shift: number) =>
    `<path fill="${fill}" d="M${-200 + shift} ${y}${repeat(10, () => 'q50 -46 100 0t100 0')}V480H-200Z"/>`;
  return (
    repeat(18, ray) +
    `<circle cx="600" cy="250" r="165" fill="${accent}"/>` +
    wave(275, ink, 0) +
    wave(305, pop, -70) +
    wave(365, ink, -30) +
    wave(388, '#0f5fa8', -120)
  );
}

/** Cut-paper confetti: streamers, dots and slips. */
export function confetti({ ink, accent, pop }: Theme): string {
  const next = seeded(11);
  const colors = [accent, pop, ink, '#ffffff', '#ffb52e'];
  return repeat(84, (i) => {
    const x = Math.round((i % 14) * 88 + next() * 70);
    const y = Math.round(Math.floor(i / 14) * 82 + next() * 60 - 10);
    const turn = Math.round(next() * 180);
    const fill = colors[i % colors.length];
    const shapes = [
      `<rect x="-9" y="-24" width="18" height="48" rx="3" fill="${fill}"/>`,
      `<circle r="15" fill="${fill}"/>`,
      `<path d="M-36 0q12 -24 24 0t24 0t24 0" fill="none" stroke="${fill}" stroke-width="9" stroke-linecap="round"/>`,
    ];
    return `<g transform="translate(${x} ${y}) rotate(${turn})">${shapes[i % shapes.length]}</g>`;
  });
}
