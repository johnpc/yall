import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../testing/renderApp';
import { sampleEvent, sampleRsvp } from '../../testing/sampleEvent';
import { wideScreen } from '../../testing/screen';
import * as authApi from '../auth/authApi';
import * as eventsApi from '../events/eventsApi';
import * as repliesApi from '../events/repliesApi';
import * as guestsApi from './guestsApi';

vi.mock('../../lib/backend', () => ({ backend: {} }));
const pickLast = vi.hoisted(() => ({ id: 'guest', options: [] as string[] }));
vi.mock('../../lib/useChoice', () => ({
  useChoice:
    () =>
    ({ onPick, options }: { onPick: (id: string) => void; options: [string, string][] }) => {
      pickLast.options = options.map(([id]) => id);
      onPick(pickLast.id);
    },
}));
vi.mock('../../lib/useConfirm', () => ({
  useConfirm: () => (question: { onConfirm: () => void }) => question.onConfirm(),
}));

const invited = (id: string, name: string) => ({
  eventId: 'event-1',
  id,
  name,
  phone: '989-555-0100',
  textedAt: null,
});

beforeEach(() => {
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({ owner: 'h', name: 'June', email: 'j@x.io' });
  const rsvps = [
    sampleRsvp({ id: 'r-kat', name: 'Katharine Greene', partySize: 2, guests: ['Shai'] }),
  ];
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([sampleEvent({ rsvps })]);
  vi.spyOn(guestsApi, 'fetchGuests').mockResolvedValue([
    invited('g-zed', 'Zed Ames'),
    invited('g-kat', 'Katharine Greene'),
    invited('g-shai', 'Shai Madjar'),
  ]);
});

const list = async () => {
  renderApp('/events/event-1');
  await screen.findByText('Shai Madjar');
  return document.querySelector('details.guest-list') as HTMLDetailsElement;
};
const names = (details: Element) =>
  [...details.querySelectorAll('li strong')].map((strong) => strong.textContent);

describe('the merged guest list', () => {
  it('starts folded, best news first, and counts a plus-one as answered', async () => {
    const details = await list();
    expect(details.open).toBe(false);
    expect(within(details).getByText('3 people invited')).toBeInTheDocument();
    expect(names(details)).toEqual(['Katharine Greene', 'Shai Madjar', 'Zed Ames']);
    const shai = screen.getByText('Shai Madjar').closest('li');
    expect(shai).toHaveTextContent('Going');
    expect(shai).toHaveTextContent('Katharine Greene replied for them');
    expect(screen.getByText('Nudge 1 person who hasn’t replied')).toBeInTheDocument();
    expect(screen.getByText('Awaiting RSVP').previousSibling).toHaveTextContent('1');
  });

  it('starts open on a wide screen, where there is room for it', async () => {
    wideScreen();
    const details = await list();
    expect(details.open).toBe(true);
  });

  it('filters to one answer at a time', async () => {
    const details = await list();
    fireEvent.click(within(details).getByText('No reply'));
    expect(names(details)).toEqual(['Zed Ames']);
    fireEvent.click(within(details).getByText('Maybe'));
    expect(within(details).getByText('No one here.')).toBeInTheDocument();
    fireEvent.click(within(details).getByText('All'));
    expect(names(details)).toHaveLength(3);
  });

  it('asks which to remove when someone is both invited and answered', async () => {
    const removeGuest = vi.spyOn(guestsApi, 'removeGuest').mockResolvedValue();
    const removeRsvp = vi.spyOn(repliesApi, 'removeRsvp').mockResolvedValue();
    await list();
    const remove = () =>
      screen.getByText('Katharine Greene').closest('li')?.querySelector('ion-button:last-of-type');
    pickLast.id = 'reply';
    fireEvent.click(remove() as Element);
    await waitFor(() => expect(removeRsvp).toHaveBeenCalled());
    expect(removeGuest).not.toHaveBeenCalled();
    pickLast.id = 'guest';
    fireEvent.click(remove() as Element);
    await waitFor(() => expect(removeGuest).toHaveBeenCalled());
  });

  it('lets the host answer for a guest who told them in person, and take it back', async () => {
    const answer = vi.spyOn(repliesApi, 'answerFor').mockResolvedValue();
    const removeRsvp = vi.spyOn(repliesApi, 'removeRsvp').mockResolvedValue();
    await list();
    const zed = () => screen.getByText('Zed Ames').closest('li');
    // Not offered for someone a friend already answered for.
    expect(screen.getByText('Shai Madjar').closest('li')).not.toHaveTextContent('Set their RSVP');
    pickLast.id = 'maybe';
    fireEvent.click(within(zed() as HTMLElement).getByText('Set their RSVP'));
    expect(pickLast.options).toEqual(['going', 'maybe', 'no']);
    await waitFor(() => expect(zed()).toHaveTextContent('Maybe'));
    expect(zed()).toHaveTextContent('You answered for them');
    expect(answer.mock.calls[0]?.[0]).toEqual({
      eventId: 'event-1',
      guestId: 'g-zed',
      name: 'Zed Ames',
      status: 'maybe',
      again: false,
    });
    pickLast.id = 'clear';
    fireEvent.click(within(zed() as HTMLElement).getByText('Change their RSVP'));
    expect(pickLast.options).toContain('clear');
    await waitFor(() => expect(removeRsvp.mock.calls[0]?.[0]).toMatchObject({ id: 'host-g-zed' }));
    await waitFor(() => expect(zed()).toHaveTextContent('No reply yet'));
  });
});
