export const APPEARANCES = ['system', 'light', 'dark'] as const;
export type Appearance = (typeof APPEARANCES)[number];

const KEY = 'yall:appearance';
const darkQuery = '(prefers-color-scheme: dark)';

export const readAppearance = (): Appearance =>
  APPEARANCES.find((option) => option === localStorage.getItem(KEY)) ?? 'system';

function paint(): void {
  const choice = readAppearance();
  const dark = choice === 'dark' || (choice === 'system' && matchMedia(darkQuery).matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

export function saveAppearance(choice: Appearance): void {
  localStorage.setItem(KEY, choice);
  paint();
}

/** Applies the saved choice and follows the device while it is "system". */
export function startAppearance(): void {
  paint();
  matchMedia(darkQuery).addEventListener('change', paint);
}
