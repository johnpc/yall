import { MAX_NAME, MAX_PARTY } from '../shared/invite';
import { find } from './replyFields';

interface ContactPicker {
  select(properties: string[], options: { multiple: boolean }): Promise<{ name?: string[] }[]>;
}

/** Chrome on Android offers the address book; nothing else does yet. */
type WithContacts = Navigator & { contacts?: ContactPicker };
const contactPicker = (): ContactPicker | null => (navigator as WithContacts).contacts ?? null;

const size = (): HTMLSelectElement => find<HTMLSelectElement>('[name=partySize]');
const inputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('#companion-names input'),
];

/** One optional name field for everyone beyond the guest, keeping what was typed. */
export function showCompanions(names: string[] = inputs().map((input) => input.value)): void {
  const count = Number(size().value) - 1;
  const list = find<HTMLElement>('#companion-names');
  find<HTMLElement>('#companions').hidden = count < 1;
  list.replaceChildren(
    ...Array.from({ length: count }, (_, index) => {
      const input = document.createElement('input');
      input.name = 'guest';
      input.maxLength = MAX_NAME;
      input.autocomplete = 'off';
      input.placeholder = `Guest ${index + 2}’s name`;
      input.value = names[index] ?? '';
      return input;
    }),
  );
}

/** Names typed for the companions, in order, blanks dropped. */
export const readCompanions = (): string[] =>
  inputs()
    .map((input) => input.value.trim())
    .filter(Boolean);

async function pickContacts(): Promise<void> {
  const picked = await contactPicker()
    ?.select(['name'], { multiple: true })
    .catch(() => []);
  const names = (picked ?? []).flatMap((contact) => contact.name?.[0] ?? []);
  if (!names.length) return;
  const kept = readCompanions();
  const all = [...kept, ...names.filter((name) => !kept.includes(name))].slice(0, MAX_PARTY - 1);
  size().value = String(Math.max(Number(size().value), all.length + 1));
  showCompanions(all);
}

export function setUpCompanions(): void {
  size().addEventListener('change', () => showCompanions());
  const button = find<HTMLButtonElement>('#pick-contacts');
  button.hidden = contactPicker() === null;
  button.addEventListener('click', () => void pickContacts());
  showCompanions();
}
