import { IonButton } from '@ionic/react';
import { answeredThemselves, latestByName, repliesAs } from '../../../shared/headcount';
import { eventPhase, isOpen } from '../../../shared/phase';
import type { HostEvent, HostRsvp } from './eventsApi';
import { groupReplies } from './summary';
import { useRemoveReply } from './useRemoveReply';
import './ReplyList.css';

/** " with Sam Lee (replied too) and 1 more": who a guest brings, and who has since spoken for themselves. */
function companions(rsvp: HostRsvp, all: HostRsvp[]): string {
  const replied = answeredThemselves(rsvp, all);
  const named = rsvp.guests.map((g) => (replied.includes(g) ? `${g} (replied too)` : g));
  const unnamed = rsvp.partySize - 1 - rsvp.guests.length;
  const parts = [...named, unnamed > 0 ? `${unnamed} more` : ''].filter(Boolean);
  return parts.length ? ` with ${new Intl.ListFormat('en').format(parts)}` : '';
}

/** Nothing yet, and whether more can still come. */
const NO_REPLIES = {
  open: 'No replies yet. They show up here as they come in.',
  closed: 'No one replied.',
};

export function ReplyList({ event }: { event: HostEvent }) {
  const confirmRemove = useRemoveReply();
  const groups = groupReplies(latestByName(event.rsvps));
  const open = isOpen(eventPhase(event, new Date()));
  if (!event.rsvps.length)
    return <p className="muted replies">{open ? NO_REPLIES.open : NO_REPLIES.closed}</p>;
  return (
    <section className="replies">
      <dl className="reply-totals">
        {groups.map((group) => (
          <div key={group.status}>
            <dd className="display">{group.people}</dd>
            <dt>{group.label}</dt>
          </div>
        ))}
      </dl>
      {groups.map(
        (group) =>
          group.rsvps.length > 0 && (
            <div key={group.status}>
              <h2>{group.label}</h2>
              <ul>
                {group.rsvps.map((rsvp) => (
                  <li key={rsvp.id}>
                    <div>
                      <strong>{rsvp.name}</strong>
                      <span className="muted">{companions(rsvp, event.rsvps)}</span>
                      {rsvp.note && <p>{rsvp.note}</p>}
                      {repliesAs(event.rsvps, rsvp.name) > 1 && (
                        <p className="muted reply-again">
                          Replied {repliesAs(event.rsvps, rsvp.name)} times, likely from another
                          device. This is the latest.
                        </p>
                      )}
                    </div>
                    <IonButton
                      fill="clear"
                      size="small"
                      aria-label={`Remove ${rsvp.name}`}
                      onClick={() => confirmRemove(rsvp)}
                    >
                      Remove
                    </IonButton>
                  </li>
                ))}
              </ul>
            </div>
          ),
      )}
    </section>
  );
}
