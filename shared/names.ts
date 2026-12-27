/**
 * Telling who a typed name means. Guests name the friends they bring the way they'd say it
 * ("Shai 🥄", "Gracie"), and type their own name the way they spell it ("Kody", "Kim"), while the
 * host's list has full names from the address book. A name resolves to someone on the list only
 * when exactly one person there fits it; a guess between two people is no answer at all.
 */

/** A name as words: case, accents, emoji and punctuation don't count. */
export const words = (name: string): string[] =>
  name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

/** "Kody" and "Cody": the same length, one letter apart. */
const oneLetterOff = (a: string, b: string): boolean =>
  a.length === b.length && a.length >= 4 && [...a].filter((c, i) => c !== b[i]).length === 1;

/** "Kim" and "Kimberly", "Kody" and "Cody". */
const sameFirstName = (a: string, b: string): boolean =>
  a === b ||
  (Math.min(a.length, b.length) >= 3 && (a.startsWith(b) || b.startsWith(a))) ||
  oneLetterOff(a, b);

/** How surely a typed name means someone on the list: 3 exactly, 2 nearly, 1 by first name. */
function fit(typed: string[], listed: string[]): number {
  if (!typed.length || !listed.length) return 0;
  if (typed.join(' ') === listed.join(' ')) return 3;
  const [first] = typed;
  if (typed.length === 1) return first === listed[0] ? 1 : 0;
  const sameLast = typed.at(-1) === listed.at(-1);
  return sameLast && listed.length > 1 && sameFirstName(first, listed[0]) ? 2 : 0;
}

/**
 * The people on `list` that `typed` means: everyone written exactly as the best fit (the host may
 * have added one person twice), or nobody when the best fit is shared by two different names.
 */
export function resolve<P extends { name: string }>(typed: string, list: P[]): P[] {
  const said = words(typed);
  const scored = list.map((person) => ({ person, key: words(person.name), score: 0 }));
  for (const entry of scored) entry.score = fit(said, entry.key);
  const best = Math.max(0, ...scored.map(({ score }) => score));
  const top = scored.filter(({ score }) => best > 0 && score === best);
  const names = new Set(top.map(({ key }) => key.join(' ')));
  return names.size === 1 ? top.map(({ person }) => person) : [];
}
