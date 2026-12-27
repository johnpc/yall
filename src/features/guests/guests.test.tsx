import { screen, waitFor, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, tap, typeInto } from '../../testing/renderApp';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import * as authApi from '../auth/authApi';
import * as eventsApi from '../events/eventsApi';
import * as guestsApi from './guestsApi';

vi.mock('../../lib/backend', () => ({ backend: {} }));
const { native, pick, addListener } = vi.hoisted(() => ({
  native: vi.fn(() => false),
  pick: vi.fn(),
  addListener: vi.fn(async (_event: string, _heard: (opened: { url: string }) => void) => ({
    remove: vi.fn(),
  })),
}));
vi.mock('@capacitor/core', async (actual) => ({
  ...(await actual<typeof import('@capacitor/core')>()),
  Capacitor: { isNativePlatform: native, getPlatform: () => 'web' },
  registerPlugin: () => ({ pick }),
}));
vi.mock('@capacitor/app', () => ({ App: { addListener } }));
const toast = vi.hoisted(() => vi.fn());
vi.mock('../../lib/toast', () => ({ showToast: toast }));

/** Ionic moves aria-label into its shadow button, which jsdom never builds: find icons by row. */
function rowButton(name: string, index: number): Element {
  const row = screen.getByText(name).closest('li');
  const button = row?.querySelectorAll('ion-button')[index];
  if (!button) throw new Error(`No button ${index} beside ${name}`);
  return button;
}

const sam = {
  eventId: 'event-1',
  id: 'keysam000001',
  name: 'Sam Lee',
  phone: '989-555-0100',
  textedAt: null,
};
const ana = {
  eventId: 'event-1',
  id: 'keyana000001',
  name: 'Ana Ruiz',
  phone: '989-555-0101',
  textedAt: null,
};

beforeEach(() => {
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({ owner: 'h', name: 'June', email: 'j@x.io' });
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([sampleEvent({ rsvps: [sampleRsvp()] })]);
  vi.spyOn(guestsApi, 'fetchGuests').mockResolvedValue([sam, ana]);
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
});

describe('the guest list', () => {
  it('shows where each invited guest stands and who to text', async () => {
    renderApp('/events/event-1');
    expect(await screen.findByText('Sam Lee')).toBeInTheDocument();
    const rows = screen.getAllByRole('listitem').filter((li) => li.closest('.guest-list'));
    expect(rows.find((li) => li.textContent?.includes('Sam Lee'))).toHaveTextContent(
      'No reply yet',
    );
    expect(rows.find((li) => li.textContent?.includes('Ana Ruiz'))).toHaveTextContent('Going');
    expect(screen.getByText('Nudge 1')).toBeInTheDocument();
    expect(screen.getByText('Remind 1')).toBeInTheDocument();
  });

  it('copies the text on a computer, where Messages can’t open', async () => {
    renderApp('/events/event-1');
    await screen.findByText('Sam Lee');
    fireEvent.click(rowButton('Sam Lee', 0));
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith('Message copied. Paste it into a text.'),
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      expect.stringContaining('/e/event-1?g=keysam000001'),
    );
  });

  it('adds someone by hand and from the address book', async () => {
    const add = vi
      .spyOn(guestsApi, 'addGuest')
      .mockImplementation(async (eventId, name, phone) => ({
        eventId,
        id: 'keynew000001',
        name,
        phone,
        textedAt: null,
      }));
    const select = vi.fn(async () => [{ name: ['Cy Park'], tel: ['989-555-0102'] }, { name: [] }]);
    Object.assign(navigator, { contacts: { select } });
    try {
      renderApp('/events/event-1');
      await screen.findByText('Sam Lee');
      // The form stays folded while the list has people.
      expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
      await tap('Add someone');
      typeInto('Name', 'Dee Park');
      typeInto('Phone', '989-555-0103');
      fireEvent.click(screen.getByText('Add to the list'));
      await waitFor(() => expect(add).toHaveBeenCalledWith('event-1', 'Dee Park', '989-555-0103'));
      await tap('From contacts');
      await waitFor(() => expect(add).toHaveBeenCalledWith('event-1', 'Cy Park', '989-555-0102'));
      expect(add).toHaveBeenCalledTimes(2);
    } finally {
      Object.assign(navigator, { contacts: undefined });
    }
  });

  it('uses the iOS app’s picker, and takes a no for an answer', async () => {
    const add = vi
      .spyOn(guestsApi, 'addGuest')
      .mockImplementation(async (eventId, name, phone) => ({
        eventId,
        id: 'keynew000002',
        name,
        phone,
        textedAt: null,
      }));
    native.mockReturnValue(true);
    pick.mockResolvedValueOnce({ contacts: [{ name: 'Ola Diaz', phone: '989-555-0104' }] });
    try {
      renderApp('/events/event-1');
      await screen.findByText('Sam Lee');
      await tap('From contacts');
      await waitFor(() => expect(add).toHaveBeenCalledWith('event-1', 'Ola Diaz', '989-555-0104'));
      pick.mockRejectedValueOnce(new Error('closed'));
      await tap('From contacts');
      await new Promise((settle) => setTimeout(settle, 20));
      expect(add).toHaveBeenCalledTimes(1);
    } finally {
      native.mockReturnValue(false);
    }
  });

  it('removes someone from the list', async () => {
    const remove = vi.spyOn(guestsApi, 'removeGuest').mockResolvedValue();
    renderApp('/events/event-1');
    await screen.findByText('Sam Lee');
    fireEvent.click(rowButton('Sam Lee', 1));
    await waitFor(() => expect(remove).toHaveBeenCalled());
    expect(remove.mock.calls[0]?.[0]).toMatchObject({ id: 'keysam000001' });
  });

  it('remembers who was texted, and lets the host correct it', async () => {
    const mark = vi.spyOn(guestsApi, 'markTexted').mockResolvedValue();
    renderApp('/events/event-1');
    await screen.findByText('Sam Lee');
    const toggle = () => screen.getByText('Sam Lee').closest('li')?.querySelector('.texted');
    expect(toggle()).toHaveTextContent('Mark texted');
    fireEvent.click(toggle() as Element);
    await waitFor(() => expect(toggle()).toHaveTextContent(/^Texted \w+ \d+$/));
    fireEvent.click(toggle() as Element);
    await waitFor(() => expect(toggle()).toHaveTextContent('Mark texted'));
    expect(mark.mock.calls.map(([texted]) => texted.textedAt === null)).toEqual([false, true]);
  });
});

describe('coming back from Shortcuts', () => {
  it('marks everyone the shortcut texted, once', async () => {
    const mark = vi.spyOn(guestsApi, 'markTexted').mockResolvedValue();
    renderApp('/events/event-1?texted=keysam000001-keyana000001');
    await waitFor(() => expect(toast).toHaveBeenCalledWith('Texted 2 guests'));
    expect(mark.mock.calls[0]?.[0]).toMatchObject({
      eventId: 'event-1',
      ids: ['keysam000001', 'keyana000001'],
    });
    expect(window.location.search).toBe('');
    expect(await screen.findAllByText(/^Texted \w+ \d+$/)).toHaveLength(2);
  });

  it('marks no one when the shortcut stopped part-way', async () => {
    const mark = vi.spyOn(guestsApi, 'markTexted').mockResolvedValue();
    renderApp('/events/event-1?texted=stopped');
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(expect.stringContaining('stopped part-way')),
    );
    expect(mark).not.toHaveBeenCalled();
  });

  it('hears the iOS app’s own address', async () => {
    const mark = vi.spyOn(guestsApi, 'markTexted').mockResolvedValue();
    native.mockReturnValue(true);
    addListener.mockClear();
    try {
      renderApp('/events/event-1');
      await screen.findByText('Sam Lee');
      await waitFor(() => expect(addListener).toHaveBeenCalled());
      const heard = addListener.mock.calls.at(-1)?.[1];
      heard?.({ url: 'yall://events/event-1?texted=keysam000001&result=' });
      await waitFor(() => expect(mark).toHaveBeenCalled());
      expect(mark.mock.calls[0]?.[0]).toMatchObject({ ids: ['keysam000001'] });
    } finally {
      native.mockReturnValue(false);
    }
  });
});
