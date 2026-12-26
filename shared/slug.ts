const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';

/** Twelve random letters and digits (60 bits), without look-alikes: the invite's address and its only key. */
export const newSlug = (): string =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (byte) => LETTERS[byte % LETTERS.length],
  ).join('');
