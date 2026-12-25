import { IonButton } from '@ionic/react';
import type { HostEvent } from './eventsApi';
import { groupReplies } from './summary';
import { useRemoveReply } from './useRemoveReply';
import './ReplyList.css';

export function ReplyList({ event }: { event: HostEvent }) {
  const confirmRemove = useRemoveReply(event.id);
  const groups = groupReplies(event.rsvps);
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
      {!event.rsvps.length && (
        <p className="muted">No replies yet. They show up here as they come in.</p>
      )}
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
                      {rsvp.party_size > 1 && (
                        <span className="muted"> and {rsvp.party_size - 1} more</span>
                      )}
                      {rsvp.note && <p>{rsvp.note}</p>}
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
