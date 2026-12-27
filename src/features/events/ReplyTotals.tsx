import { eventPhase, isOpen } from '../../../shared/phase';
import type { HostEvent } from './eventsApi';
import { replyTotals } from './summary';
import './ReplyTotals.css';

/** Nothing yet, and whether more can still come. */
const NO_REPLIES = {
  open: 'No replies yet. They show up here as they come in.',
  closed: 'No one replied.',
};

/** The headcount: how many are coming, might, and can't, plus-ones included. */
export function ReplyTotals({ event }: { event: HostEvent }) {
  const open = isOpen(eventPhase(event, new Date()));
  if (!event.rsvps.length)
    return <p className="muted replies">{open ? NO_REPLIES.open : NO_REPLIES.closed}</p>;
  return (
    <dl className="reply-totals">
      {replyTotals(event.rsvps).map((total) => (
        <div key={total.status}>
          <dd className="display">{total.people}</dd>
          <dt>{total.label}</dt>
        </div>
      ))}
    </dl>
  );
}
