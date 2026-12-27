import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonRouterLink,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { LoadState } from '../../components/LoadState';
import { replyNews } from '../../../shared/replyNews';
import { useEvents } from '../events/useEvents';
import { feedDays, timeOf, type FeedEntry } from './feed';
import { NotifyCard } from './NotifyCard';
import './ActivityPage.css';

function Entry({ rsvp, event, updated }: FeedEntry) {
  return (
    <li>
      <IonRouterLink routerLink={`/events/${event.id}`}>
        <div className="entry">
          <div>
            <strong>{replyNews(rsvp, updated)}</strong>
            <span className="muted">{event.title}</span>
            {rsvp.note && <p>“{rsvp.note}”</p>}
          </div>
          <time className="muted" dateTime={rsvp.updatedAt}>
            {timeOf(rsvp.updatedAt)}
          </time>
        </div>
      </IonRouterLink>
    </li>
  );
}

/** Every reply as it came in, across all events. Where a notification leads. */
export function ActivityPage() {
  const { events, isLoading, isError, retry } = useEvents();
  const days = feedDays(events, new Date());
  const empty = days.length === 0 && (
    <>
      <h2>No replies yet</h2>
      <p>Each one shows up here as it comes in.</p>
      <NotifyCard help />
    </>
  );
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/" text="Events" />
          </IonButtons>
          <IonTitle>Activity</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState isLoading={isLoading} isError={isError} onRetry={retry} empty={empty}>
          <div className="page activity">
            <NotifyCard help />
            {days.map(({ label, entries }) => (
              <section key={label}>
                <h2>{label}</h2>
                <ul>
                  {entries.map((entry) => (
                    <Entry key={entry.rsvp.id} {...entry} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
