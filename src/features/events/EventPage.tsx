import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonToolbar,
} from '@ionic/react';
import { useParams } from 'react-router-dom';
import { LoadState } from '../../components/LoadState';
import type { HostEvent } from './eventsApi';
import { InviteCard } from './InviteCard';
import { ReplyList } from './ReplyList';
import { SharePanel } from './SharePanel';
import { eventWhen } from './summary';
import { useEventActions } from './useEventActions';
import { useEvent } from './useEvents';
import './EventPage.css';

function EventDetail({ event }: { event: HostEvent }) {
  const { cancel, restore, destroy } = useEventActions();
  return (
    <div className="page event-page">
      <InviteCard theme={event.theme} title={event.title} when={eventWhen(event)}>
        {event.canceled && <strong>Canceled</strong>}
      </InviteCard>
      {!event.canceled && <SharePanel event={event} />}
      <ReplyList event={event} />
      <footer>
        <IonButton fill="clear" onClick={() => (event.canceled ? restore(event) : cancel(event))}>
          {event.canceled ? 'Bring event back' : 'Cancel event'}
        </IonButton>
        <IonButton fill="clear" onClick={() => destroy(event)}>
          Delete event
        </IonButton>
      </footer>
    </div>
  );
}

export function EventPage() {
  const { id = '' } = useParams();
  const { event, isLoading, isError, retry } = useEvent(id);
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/" text="Events" />
          </IonButtons>
          <IonButtons slot="end">
            {event && <IonButton routerLink={`/events/${id}/edit`}>Edit</IonButton>}
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState
          isLoading={isLoading}
          isError={isError}
          onRetry={retry}
          empty={!event && <h2>That event is gone</h2>}
        >
          {event && <EventDetail event={event} />}
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
