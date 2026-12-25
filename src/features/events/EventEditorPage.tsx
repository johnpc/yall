import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useParams } from 'react-router-dom';
import { LoadState } from '../../components/LoadState';
import { EventForm } from './EventForm';
import { useEvent } from './useEvents';

/** Creates an event at /new, edits one at /events/:id/edit. */
export function EventEditorPage() {
  const { id = '' } = useParams();
  const { event, isLoading, isError, retry } = useEvent(id);
  const missing = id !== '' && !event;
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={id ? `/events/${id}` : '/'} text="Cancel" icon="" />
          </IonButtons>
          <IonTitle>{id ? 'Edit event' : 'New event'}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState
          isLoading={missing && isLoading}
          isError={missing && isError}
          onRetry={retry}
          empty={missing && <h2>That event is gone</h2>}
        >
          <EventForm key={id} event={event ?? undefined} />
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
