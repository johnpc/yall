import type { Rsvp, RsvpStatus } from '../shared/invite';
import { readCompanions, showCompanions } from './companions';

const STATES: Record<RsvpStatus, string> = {
  going: 'You’re going. See you there!',
  maybe: 'You’re a maybe. Change it any time.',
  no: 'You can’t go. Change it any time.',
};

export const find = <T extends Element>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

export const choices = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>('[data-status]'),
];

/** Shows a saved reply in the bar, and fills the form so changing it is quick. */
export function showReply(reply: Rsvp): void {
  for (const choice of choices()) {
    choice.setAttribute('aria-pressed', String(choice.dataset.status === reply.status));
  }
  find('#reply-state').textContent = STATES[reply.status];
  find<HTMLElement>('#save-date').hidden = reply.status === 'no';
  find<HTMLInputElement>('[name=name]').value = reply.name;
  find<HTMLSelectElement>('[name=partySize]').value = String(reply.partySize);
  showCompanions(reply.guests);
  find<HTMLTextAreaElement>('[name=note]').value = reply.note;
}

/** Fills in the name they replied with last time, on any invite, unless they're typing one. */
export function showName(name: string): void {
  const input = find<HTMLInputElement>('[name=name]');
  if (!input.value) input.value = name;
}

/** What the guest typed. Someone who can't come counts as one, and brings no one. */
export function readReply(form: HTMLFormElement, status: RsvpStatus): Rsvp {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? '').trim();
  const partySize = status === 'no' ? 1 : Number(text('partySize'));
  const guests = status === 'no' ? [] : readCompanions().slice(0, partySize - 1);
  return { name: text('name'), status, partySize, note: text('note'), guests };
}
