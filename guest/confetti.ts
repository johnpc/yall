const COLORS = ['#ffc64a', '#c81e5b', '#53b9e6', '#ffffff', '#2f7d6d'];

/** A burst of paper from the reply bar. Skipped for guests who ask for less motion. */
export function celebrate(): void {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let index = 0; index < 48; index += 1) {
    const fleck = document.createElement('i');
    fleck.className = 'fleck';
    fleck.style.cssText = `left:50%;bottom:6rem;background:${COLORS[index % COLORS.length]}`;
    document.body.append(fleck);
    const x = (Math.random() - 0.5) * innerWidth;
    const y = -(0.3 + Math.random() * 0.55) * innerHeight;
    const turn = Math.random() * 900;
    const flight = fleck.animate(
      [
        { transform: 'none' },
        {
          transform: `translate(${x * 0.8}px, ${y}px) rotate(${turn / 2}deg)`,
          offset: 0.4,
          easing: 'ease-in',
        },
        { transform: `translate(${x}px, 40vh) rotate(${turn}deg)` },
      ],
      { duration: 1400 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)' },
    );
    flight.onfinish = () => fleck.remove();
  }
}
