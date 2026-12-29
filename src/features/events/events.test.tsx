import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, submitForm, tap, typeInto } from '../../testing/renderApp';
import { sampleEvent } from '../../testing/sampleEvent';
import { wideScreen } from '../../testing/screen';
import * as authApi from '../auth/authApi';
import * as guestsApi from '../guests/guestsApi';
import { toLocalInput } from './localTime';
import * as eventsApi from './eventsApi';
import * as repliesApi from './repliesApi';
import * as museApi from './museApi';

vi.mock('../../lib/backend', () => ({ backend: {} }));
const confirmLast = vi.hoisted(() => vi.fn());
vi.mock('../../lib/useConfirm', () => ({
  useConfirm: () => (question: { onConfirm: () => void }) => {
    confirmLast(question);
    question.onConfirm();
  },
}));

vi.mock('../../lib/useChoice', () => ({
  useChoice:
    () =>
    ({ onPick }: { onPick: (id: string) => void }) =>
      onPick('hype'),
}));

const event = sampleEvent();

beforeEach(() => {
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({
    owner: 'host-1',
    name: 'June Park',
    email: 'june@example.com',
  });
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([event]);
});

describe('the event list', () => {
  it('shows each event with its replies', async () => {
    renderApp();
    expect(await screen.findByText('Sunday supper')).toBeInTheDocument();
    expect(screen.getByText('2 going')).toBeInTheDocument();
    expect(screen.getByText('Coming up')).toBeInTheDocument();
    expect(screen.queryByText('Happening now')).not.toBeInTheDocument();
    expect(screen.queryByText('Past')).not.toBeInTheDocument();
  });

  it('keeps tonight apart from what’s ahead and what’s done', async () => {
    const soon = Date.now();
    const tonight = sampleEvent({
      id: 'now',
      title: 'Tonight',
      startsAt: new Date(soon - 3_600_000).toISOString(),
      endsAt: new Date(soon + 3_600_000).toISOString(),
    });
    const done = sampleEvent({
      id: 'done',
      title: 'Last week',
      startsAt: '2020-01-01T00:00:00Z',
      endsAt: '2020-01-01T03:00:00Z',
    });
    vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([done, event, tonight]);
    renderApp();
    expect(await screen.findByText('Happening now')).toBeInTheDocument();
    expect(screen.getByText('Coming up')).toBeInTheDocument();
    expect(screen.getByText('Past')).toBeInTheDocument();
    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual([
      'Happening now',
      'Tonight',
      'Coming up',
      'Sunday supper',
      'Past',
      'Last week',
    ]);
  });

  it('invites a new host to create something', async () => {
    vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([]);
    renderApp();
    expect(await screen.findByText('Who’s coming over?')).toBeInTheDocument();
  });

  it('recovers from a failed load', async () => {
    vi.spyOn(eventsApi, 'fetchEvents').mockRejectedValueOnce(new Error('offline'));
    renderApp();
    await tap('Try again');
    expect(await screen.findByText('Sunday supper')).toBeInTheDocument();
  });
});

describe('an event', () => {
  it('shows who replied and what they said', async () => {
    renderApp('/events/event-1');
    expect(await screen.findByText('Ana Ruiz')).toBeInTheDocument();
    expect(screen.getByText('Bringing salad')).toBeInTheDocument();
    expect(screen.getByText('view as guest')).toHaveAttribute(
      'href',
      expect.stringContaining('/e/event-1'),
    );
  });

  it('folds More actions on the phone and opens it on a wide screen', async () => {
    renderApp('/events/event-1');
    await screen.findByText('Ana Ruiz');
    const more = () => document.querySelector('details.more-actions') as HTMLDetailsElement;
    expect(more().open).toBe(false);
    cleanup();
    wideScreen();
    renderApp('/events/event-1');
    await screen.findByText('Ana Ruiz');
    expect(more().open).toBe(true);
  });

  it('cancels on tap, before the server answers', async () => {
    const update = vi.spyOn(eventsApi, 'updateEvent').mockReturnValue(new Promise(() => undefined));
    renderApp('/events/event-1');
    await tap('Cancel event');
    expect(await screen.findByText('Bring event back')).toBeInTheDocument();
    expect(update.mock.calls[0]?.[0]).toEqual({ id: 'event-1', change: { canceled: true } });
  });

  it('puts things back when the server refuses', async () => {
    vi.spyOn(eventsApi, 'updateEvent').mockRejectedValue(new Error('no'));
    renderApp('/events/event-1');
    await tap('Cancel event');
    await waitFor(() => expect(screen.getByText('Cancel event')).toBeInTheDocument());
  });

  it('removes a reply', async () => {
    const remove = vi.spyOn(repliesApi, 'removeRsvp').mockResolvedValue();
    renderApp('/events/event-1');
    const row = (await screen.findByText('Ana Ruiz')).closest('li');
    fireEvent.click(row?.querySelector('ion-button:last-of-type') as Element);
    await waitFor(() => expect(screen.queryByText('Ana Ruiz')).not.toBeInTheDocument());
    expect(remove.mock.calls[0]?.[0]).toMatchObject({ eventId: 'event-1', id: 'rsvp-1' });
  });

  it('deletes the event', async () => {
    const remove = vi.spyOn(eventsApi, 'deleteEvent').mockResolvedValue();
    renderApp('/events/event-1');
    await tap('Delete event');
    await waitFor(() => expect(remove.mock.calls[0]?.[0].id).toBe('event-1'));
    expect(confirmLast).toHaveBeenCalledWith(
      expect.objectContaining({ header: 'Delete Sunday supper?' }),
    );
  });

  it('stops offering the invite once the event has ended', async () => {
    const ended = sampleEvent({
      startsAt: '2020-01-01T00:00:00Z',
      endsAt: '2020-01-01T03:00:00Z',
      rsvps: [],
    });
    vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([ended]);
    renderApp('/events/event-1');
    expect(await screen.findByText('This event has ended')).toBeInTheDocument();
    expect(screen.getByText(/no longer takes replies/)).toBeInTheDocument();
    expect(screen.getByText('No one replied.')).toBeInTheDocument();
    expect(screen.queryByText('Share Invite Link')).not.toBeInTheDocument();
    expect(screen.queryByText('Cancel event')).not.toBeInTheDocument();
    expect(screen.getByText('Delete event')).toBeInTheDocument();
  });

  it('lets the host leave a note and a link for after the party, once it’s over', async () => {
    const ended = sampleEvent({ startsAt: '2020-01-01T00:00:00Z', endsAt: '2020-01-01T03:00:00Z' });
    vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([ended]);
    const update = vi.spyOn(eventsApi, 'updateEvent').mockResolvedValue();
    renderApp('/events/event-1');
    expect(await screen.findByText('After the party')).toBeInTheDocument();
    typeInto('A note for everyone', ' Thanks for coming! ');
    typeInto('A link (photos, a recap…)', 'photos.example/nye');
    submitForm();
    await waitFor(() =>
      expect(update.mock.calls[0]?.[0]).toEqual({
        id: 'event-1',
        change: { afterNote: 'Thanks for coming!', afterLink: 'https://photos.example/nye' },
      }),
    );
  });

  it('offers nothing for after the party while the event is still on', async () => {
    renderApp('/events/event-1');
    await screen.findByText('Ana Ruiz');
    expect(screen.queryByText('After the party')).not.toBeInTheDocument();
  });

  it('explains a canceled event and offers to bring it back', async () => {
    vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([sampleEvent({ canceled: true })]);
    renderApp('/events/event-1');
    expect(await screen.findByText('Bring event back')).toBeInTheDocument();
    expect(screen.getByText(/Bring it back to take replies again/)).toBeInTheDocument();
    expect(screen.queryByText('Share Invite Link')).not.toBeInTheDocument();
  });

  it('says when an event is gone', async () => {
    renderApp('/events/nope');
    expect(await screen.findByText('That event is gone')).toBeInTheDocument();
  });
});

describe('the event form', () => {
  it('creates an event and opens it', async () => {
    const created = sampleEvent({ id: 'event-2', title: 'Porch hang', rsvps: [] });
    const create = vi.spyOn(eventsApi, 'createEvent').mockResolvedValue(created);
    renderApp('/new');
    await screen.findByText('Look');
    submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent('Give your event a name.');
    typeInto('Event name', 'Porch hang');
    await tap('Porch');
    submitForm();
    await waitFor(() => expect(window.location.pathname).toBe('/events/event-2'));
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      title: 'Porch hang',
      hostName: 'June Park',
      theme: 'porch',
    });
  });

  it('writes the details in a vibe, and gives the host’s own words back', async () => {
    const write = vi.spyOn(museApi, 'writeDetails').mockResolvedValue('Loud and late.');
    renderApp('/new');
    await screen.findByText('Look');
    typeInto('Event name', 'NYE');
    typeInto('Details (optional)', 'Bring ice');
    await tap('Rewrite the details');
    const details = screen.getByLabelText('Details (optional)');
    await waitFor(() => expect(details).toHaveValue('Loud and late.'));
    expect(write.mock.calls[0]?.[0]).toMatchObject({
      title: 'NYE',
      vibe: 'hype',
      hints: 'Bring ice',
    });
    await tap('Put mine back');
    await waitFor(() => expect(details).toHaveValue('Bring ice'));
  });

  it('draws a banner and removes it', async () => {
    const draw = vi.spyOn(museApi, 'makeBanner').mockResolvedValue('banners/abc.png');
    renderApp('/new');
    await screen.findByText('Look');
    typeInto('Event name', 'NYE');
    await tap('Draw a banner');
    const banner = await screen.findByRole('presentation');
    expect(banner).toHaveAttribute('src', expect.stringContaining('/b/abc.png'));
    expect(draw).toHaveBeenCalledWith('NYE', 'hype', 'supper');
    await tap('Remove banner');
    await waitFor(() => expect(screen.queryByRole('presentation')).not.toBeInTheDocument());
  });

  it('says what’s wrong beside the button: no name yet, or the muse failed', async () => {
    const draw = vi.spyOn(museApi, 'makeBanner').mockRejectedValue(new Error('Couldn’t draw.'));
    renderApp('/new');
    await screen.findByText('Look');
    await tap('Draw a banner');
    expect(await screen.findByRole('alert')).toHaveTextContent('Give your event a name first.');
    expect(draw).not.toHaveBeenCalled();
    typeInto('Event name', 'NYE');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await tap('Draw a banner');
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t draw.');
  });

  it('says so under the button when the server refuses the new event', async () => {
    vi.spyOn(eventsApi, 'createEvent').mockRejectedValue(
      new Error('Couldn’t create the event. Try again.'),
    );
    renderApp('/new');
    await screen.findByText('Look');
    typeInto('Event name', 'Porch hang');
    submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t create the event. Try again.',
    );
    expect(window.location.pathname).toBe('/new');
  });

  it('makes the next one four weeks on, and carries the guest list over', async () => {
    const sam = {
      eventId: 'event-1',
      id: 'keysam000001',
      name: 'Sam Lee',
      phone: '989-555-0100',
      textedAt: null,
    };
    vi.spyOn(guestsApi, 'fetchGuests').mockResolvedValue([sam]);
    const add = vi
      .spyOn(guestsApi, 'addGuest')
      .mockImplementation(async (eventId, name, phone) => ({
        eventId,
        id: 'keynew000001',
        name,
        phone,
        textedAt: null,
      }));
    // The backend remembers what was created, as the real one would when the list refetches.
    const list = [event];
    vi.spyOn(eventsApi, 'fetchEvents').mockImplementation(async () => list);
    const create = vi.spyOn(eventsApi, 'createEvent').mockImplementation(async (details) => {
      const made = { ...event, ...details, id: 'event-2', rsvps: [] };
      list.push(made);
      return made;
    });
    renderApp('/events/event-1/next');
    expect(await screen.findByText('The next one')).toBeInTheDocument();
    expect(await screen.findByLabelText('Event name')).toHaveValue('Sunday supper');
    // Saturday January 16 at 7 PM Detroit becomes Saturday February 13 at 7 PM.
    expect(screen.getByLabelText('Starts')).toHaveValue(
      toLocalInput(new Date('2027-02-14T00:00:00Z')),
    );
    submitForm();
    await waitFor(() => expect(add).toHaveBeenCalledWith('event-2', 'Sam Lee', '989-555-0100'));
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      title: 'Sunday supper',
      startsAt: '2027-02-14T00:00:00.000Z',
      endsAt: '2027-02-14T03:00:00.000Z',
    });
    expect(await screen.findByText('Repeat this event')).toBeInTheDocument();
  });

  it('saves an edit', async () => {
    const update = vi.spyOn(eventsApi, 'updateEvent').mockResolvedValue();
    renderApp('/events/event-1/edit');
    await screen.findByText('Save changes');
    typeInto('Details (optional)', 'Bring a chair');
    submitForm();
    await waitFor(() =>
      expect(update.mock.calls[0]?.[0]).toMatchObject({
        id: 'event-1',
        change: { description: 'Bring a chair', title: 'Sunday supper' },
      }),
    );
  });
});
