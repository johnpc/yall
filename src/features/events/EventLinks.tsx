import { IonRouterLink } from '@ionic/react';
import { bannerUrl } from '../../lib/inviteLink';
import type { HostEvent } from './eventsApi';
import { InviteCard } from './InviteCard';
import { eventWhen, groupReplies, PHASE_LABELS } from './summary';

function replyLine({ canceled, rsvps }: HostEvent): string {
  if (canceled) return PHASE_LABELS.canceled;
  const [going, maybe] = groupReplies(rsvps);
  if (!rsvps.length) return 'No replies yet';
  return [`${going?.people ?? 0} going`, maybe?.people ? `${maybe.people} maybe` : '']
    .filter(Boolean)
    .join(', ');
}

/** A titled run of events; nothing at all when there are none. */
export function EventLinks({ title, events }: { title: string; events: HostEvent[] }) {
  if (!events.length) return null;
  return (
    <section className="event-links">
      <h2>{title}</h2>
      {events.map((event) => (
        <IonRouterLink key={event.id} routerLink={`/events/${event.id}`}>
          <InviteCard
            theme={event.theme}
            banner={bannerUrl(event.bannerKey)}
            title={event.title}
            when={eventWhen(event)}
            muted={event.canceled}
          >
            <p className="event-replies">{replyLine(event)}</p>
          </InviteCard>
        </IonRouterLink>
      ))}
    </section>
  );
}
