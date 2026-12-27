import { eventPhase, isOpen } from '../../../shared/phase';
import { waitingOn } from '../../../shared/roster';
import { useGuests } from '../guests/useGuests';
import type { HostEvent } from './eventsApi';
import { replyTotals } from './summary';
import './ReplyTotals.css';

/** Nothing yet, and whether more can still come. */
const NO_REPLIES = {
  open: 'No replies yet. They show up here as they come in.',
  closed: 'No one replied.',
};

/** The headcount, plus-ones included, and how many on the list nobody has answered for. */
export function ReplyTotals({ event }: { event: HostEvent }) {
  const { guests } = useGuests(event.id);
  const open = isOpen(eventPhase(event, new Date()));
  const empty = <p className="muted replies">{open ? NO_REPLIES.open : NO_REPLIES.closed}</p>;
  if (!event.rsvps.length && !guests.length) return empty;
  const awaiting = {
    status: 'awaiting',
    label: 'Awaiting RSVP',
    people: waitingOn(guests, event.rsvps).length,
  };
  const totals = [...replyTotals(event.rsvps), ...(guests.length ? [awaiting] : [])];
  return (
    <>
      <dl className="reply-totals">
        {totals.map(({ status, label, people }) => (
          <div key={status}>
            <dd className="display">{people}</dd>
            <dt>{label}</dt>
          </div>
        ))}
      </dl>
      {!event.rsvps.length && empty}
    </>
  );
}
