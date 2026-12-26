import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInvitePage } from '../server/invitePage';
import type { Invite, Rsvp } from '../shared/invite';
import { sampleInvite } from '../shared/testing/sampleInvite';
import { describeGuests } from './guestList';
import { startInvite } from './invite';
import { guestToken, savedToken } from './replies';

const NOW = new Date('2027-01-11T12:00:00Z');
vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
const saved: Rsvp = {
  name: 'Rae',
  status: 'maybe',
  partySize: 3,
  note: 'Late',
  guests: ['Sam Lee'],
};
const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
const text = (selector: string) => document.querySelector(selector)?.textContent;
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

async function openPage(answers: Array<Response | Error>, invite: Invite = sampleInvite()) {
  const page = new DOMParser().parseFromString(
    String(await renderInvitePage(sampleInvite(), 'https://yall.jpc.io/e/x', NOW)),
    'text/html',
  );
  document.body.replaceWith(document.importNode(page.body, true));
  const fetch = vi.fn(async (..._call: Parameters<typeof globalThis.fetch>) => {
    const answer = answers.shift() ?? json({ invite, reply: null });
    if (answer instanceof Error) throw answer;
    return answer;
  });
  vi.stubGlobal('fetch', fetch);
  await startInvite();
  return fetch;
}

const choose = (status: string) =>
  document.querySelector<HTMLButtonElement>(`[data-status=${status}]`)?.click();
async function sendForm(name: string) {
  const input = document.querySelector<HTMLInputElement>('[name=name]');
  if (input) input.value = name;
  document.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  await settle();
}

beforeEach(() => {
  // jsdom has neither modal dialogs nor the Web Animations API.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const flight = { onfinish: null };
  Object.assign(Element.prototype, { animate: vi.fn(() => flight) });
});

describe('inviting a friend', () => {
  const invite = async () => {
    document.querySelector<HTMLButtonElement>('#invite-friend')?.click();
    await settle();
  };

  it('shares the plain link, never the guest’s personal one', async () => {
    const share = vi.fn(async () => undefined);
    Object.assign(navigator, { share });
    window.history.replaceState(null, '', '/e/x?g=invitedkey01');
    try {
      await openPage([]);
      expect(document.querySelector('#friends')).not.toHaveAttribute('hidden');
      await invite();
      expect(share).toHaveBeenCalledWith({ url: `${location.origin}/e/${sampleInvite().slug}` });
    } finally {
      Object.assign(navigator, { share: undefined });
      window.history.replaceState(null, '', '/');
    }
  });

  it('copies the link where there’s no share sheet, or shows it when that fails', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error());
    Object.assign(navigator, { clipboard: { writeText } });
    await openPage([]);
    await invite();
    expect(text('#friend-state')).toBe('Link copied. Send it to your friend.');
    await invite();
    expect(text('#friend-state')).toContain(`/e/${sampleInvite().slug}`);
  });

  it('stops once the event is canceled', async () => {
    const canceled = sampleInvite({ canceled: true });
    await openPage([json({ invite: canceled, reply: null })], canceled);
    expect(document.querySelector('#friends')).toHaveAttribute('hidden');
  });
});

describe('the invite script', () => {
  it('shows who’s going and restores this guest’s reply', async () => {
    await openPage([json({ invite: sampleInvite(), reply: saved })]);
    expect(text('#guests')).toBe('3 goingAna and Ben');
    expect(text('#reply-state')).toContain('You’re a maybe');
    expect(document.querySelector('[data-status=maybe]')).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelector<HTMLInputElement>('[name=name]')?.value).toBe('Rae');
    expect(
      [...document.querySelectorAll<HTMLInputElement>('[name=guest]')].map((i) => i.value),
    ).toEqual(['Sam Lee', '']);
  });

  it('asks who’s coming along once the party grows, and sends their names', async () => {
    const fetch = await openPage([json({ invite: sampleInvite(), reply: null }), json({})]);
    choose('going');
    expect(document.querySelector('#companions')).toHaveAttribute('hidden');
    const size = document.querySelector<HTMLSelectElement>('[name=partySize]');
    if (size) size.value = '3';
    size?.dispatchEvent(new Event('change'));
    const fields = document.querySelectorAll<HTMLInputElement>('[name=guest]');
    expect(fields).toHaveLength(2);
    expect(document.querySelector('#companions')).not.toHaveAttribute('hidden');
    const [first] = fields;
    if (first) first.value = ' Sam Lee ';
    await sendForm('Ana');
    expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toMatchObject({
      partySize: 3,
      guests: ['Sam Lee'],
    });
  });

  it('keeps the guest list hidden when the host turned it off', async () => {
    await openPage([], sampleInvite({ showGuestList: false }));
    expect(document.querySelector('#guests')).toHaveAttribute('hidden');
  });

  it('sends a reply and offers the calendar', async () => {
    const fetch = await openPage([json({ invite: sampleInvite(), reply: null }), json({})]);
    choose('going');
    expect(document.querySelector('dialog')?.open).toBe(true);
    await sendForm('Ana');
    expect(JSON.parse(String(fetch.mock.calls[1]?.[1]?.body))).toEqual({
      name: 'Ana',
      status: 'going',
      partySize: 1,
      note: '',
      guests: [],
    });
    expect(document.querySelector('dialog')?.open).toBe(false);
    expect(text('#reply-state')).toContain('You’re going');
    expect(document.querySelector('#save-date')).not.toHaveAttribute('hidden');
  });

  it('asks for a headcount only from guests who might come', async () => {
    await openPage([]);
    choose('no');
    expect(document.querySelector('#party')).toHaveAttribute('hidden');
    document.querySelector<HTMLButtonElement>('#close-sheet')?.click();
    expect(document.querySelector('dialog')?.open).toBe(false);
  });

  it.each([
    [json({ error: 'event_canceled' }, 409), 'The host canceled this event.'],
    [new TypeError('offline'), 'Your reply didn’t send. Check your connection and try again.'],
  ])('explains a reply that didn’t go through', async (answer, message) => {
    await openPage([json({ invite: sampleInvite(), reply: null }), answer]);
    choose('going');
    await sendForm('Ana');
    expect(text('#reply-error')).toBe(message);
    expect(document.querySelector('dialog')?.open).toBe(true);
  });

  it('closes a cached page once the host has canceled', async () => {
    await openPage([json({ invite: sampleInvite({ canceled: true }), reply: saved })]);
    expect(text('#badge')).toBe('This event is canceled');
    expect(document.querySelector('#bar')).toHaveAttribute('hidden');
    expect(document.querySelector('#calendar')).toHaveAttribute('hidden');
    expect(text('#reply-state')).toBe('Can you make it?');
  });

  it('shows the host’s thanks and link once the live answer says it’s over', async () => {
    const over = sampleInvite({
      endsAt: '2027-01-10T03:00:00Z',
      afterNote: 'Thanks for coming!',
      afterLink: 'https://photos.example/nye',
    });
    await openPage([json({ invite: over, reply: saved })]);
    expect(document.querySelector('#after')).not.toHaveAttribute('hidden');
    expect(text('#after-note')).toBe('Thanks for coming!');
    const link = document.querySelector<HTMLAnchorElement>('#after-link');
    expect(link?.href).toBe('https://photos.example/nye');
    expect(link?.textContent).toBe('Open photos.example');
    expect(document.querySelector('#bar')).toHaveAttribute('hidden');
  });

  it('keeps the after-party section out of sight while the event is on', async () => {
    await openPage([json({ invite: sampleInvite({ afterNote: 'Thanks!' }), reply: null })]);
    expect(document.querySelector('#after')).toHaveAttribute('hidden');
  });

  it('closes the page behind a reply the host no longer takes', async () => {
    const canceled = sampleInvite({ canceled: true });
    await openPage([
      json({ invite: sampleInvite(), reply: null }),
      json({ error: 'event_over' }, 409),
      json({ invite: canceled, reply: null }),
    ]);
    expect(text('#badge')).toBe('In 5 days');
    choose('going');
    await sendForm('Ana');
    expect(text('#reply-error')).toBe('This event has already ended.');
    expect(text('#badge')).toBe('This event is canceled');
    expect(document.querySelector('#bar')).toHaveAttribute('hidden');
  });

  it('fills the companions from the address book where the browser offers one', async () => {
    const select = vi.fn(async () => [{ name: ['Sam Lee'] }, { name: ['Cy Park'] }, { name: [] }]);
    Object.assign(navigator, { contacts: { select } });
    try {
      await openPage([json({ invite: sampleInvite(), reply: null })]);
      choose('going');
      const button = document.querySelector<HTMLButtonElement>('#pick-contacts');
      expect(button).not.toHaveAttribute('hidden');
      button?.click();
      await settle();
      expect(select).toHaveBeenCalledWith(['name'], { multiple: true });
      expect(document.querySelector<HTMLSelectElement>('[name=partySize]')?.value).toBe('3');
      expect(
        [...document.querySelectorAll<HTMLInputElement>('[name=guest]')].map((i) => i.value),
      ).toEqual(['Sam Lee', 'Cy Park']);
      button?.click();
      await settle();
      expect(document.querySelectorAll('[name=guest]')).toHaveLength(2);
    } finally {
      Object.assign(navigator, { contacts: undefined });
    }
  });

  it('fills in the name from the host’s personal link on a first visit', async () => {
    await openPage([
      json({ invite: sampleInvite(), reply: null, guest: null, invited: 'Sam Lee' }),
    ]);
    expect(document.querySelector<HTMLInputElement>('[name=name]')?.value).toBe('Sam Lee');
  });

  it('still works as a plain page when the live data can’t load', async () => {
    await openPage([json({}, 500)]);
    expect(text('h1')).toBe('Sunday supper');
    expect(document.querySelector('#guests')).toHaveAttribute('hidden');
  });

  it('reloads an outdated page once', async () => {
    const newer = sampleInvite({ version: 1 });
    sessionStorage.setItem('yall:reloaded:1', '1');
    await openPage([], newer);
    expect(text('#guests')).toContain('3 going');
  });
});

it('keeps one unguessable token per device', () => {
  const token = guestToken();
  expect(token).toMatch(/^[0-9a-f]{64}$/);
  expect(guestToken()).toBe(token);
});

describe('a guest the server remembers', () => {
  const guest = { token: 'c'.repeat(64), name: 'Rae Kim' };
  const name = () => document.querySelector<HTMLInputElement>('[name=name]')?.value;

  it('has their name filled in on a new invite, and keeps their identity', async () => {
    const fetch = await openPage([json({ invite: sampleInvite(), reply: null, guest }), json({})]);
    expect(name()).toBe('Rae Kim');
    expect(savedToken()).toBe(guest.token);
    choose('going');
    document.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    expect(fetch.mock.calls[1]?.[1]).toMatchObject({ headers: { 'x-guest-token': guest.token } });
  });

  it('never has a name they started typing replaced', async () => {
    let answer = (_response: Response) => {};
    vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (answer = resolve)));
    const page = await renderInvitePage(sampleInvite(), 'https://yall.jpc.io/e/x', NOW);
    document.body.innerHTML = new DOMParser().parseFromString(
      String(page),
      'text/html',
    ).body.innerHTML;
    const started = startInvite();
    const input = document.querySelector<HTMLInputElement>('[name=name]');
    if (input) input.value = 'Sam';
    answer(
      json({
        invite: sampleInvite({ version: Number(document.body.dataset.version) }),
        reply: null,
        guest,
      }),
    );
    await started;
    expect(name()).toBe('Sam');
  });
});

it('lists everyone who’s going or might, and no one when the host keeps it private', async () => {
  const invite = sampleInvite({ maybes: ['Cy Park'], invited: ['Sam Lee'] });
  await openPage([json({ invite, reply: null })]);
  const everyone = () => document.querySelector('#everyone');
  expect(everyone()).not.toHaveAttribute('hidden');
  expect([...document.querySelectorAll('#everyone li')].map((li) => li.textContent)).toEqual([
    'Ana Ruiz',
    'Ben Osei',
    'and 1 more',
    'Cy Park',
    'Sam Lee',
  ]);
  const hidden = sampleInvite({ showGuestList: false, guests: [], maybes: [] });
  await openPage([json({ invite: hidden, reply: null })]);
  expect(everyone()).toHaveAttribute('hidden');
});

it('shortens a long guest list', () => {
  expect(describeGuests(['Ana', 'Ben', 'Cy', 'Dee', 'Eve', 'Fay', 'Gus', 'Hal'])).toBe(
    'Ana, Ben, Cy, Dee, Eve, Fay and 2 more',
  );
});
