import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { notificationsOutline, settingsOutline } from 'ionicons/icons';
import { LoadState } from '../../components/LoadState';
import { NotifyCard } from '../activity/NotifyCard';
import { EventLinks } from './EventLinks';
import { groupByTiming } from './summary';
import { useEvents } from './useEvents';
import './EventListPage.css';

export function EventListPage() {
  const { events, isLoading, isError, retry } = useEvents();
  const { happening, upcoming, over } = groupByTiming(events, new Date());
  const empty = events.length === 0 && (
    <>
      <h2>Who’s coming over?</h2>
      <p>Create your first event, then text the link to your people.</p>
      <IonButton routerLink="/new">Create an event</IonButton>
    </>
  );
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle className="display">yall</IonTitle>
          <IonButtons slot="end">
            <IonButton routerLink="/activity" aria-label="Activity">
              <IonIcon slot="icon-only" icon={notificationsOutline} />
            </IonButton>
            <IonButton routerLink="/settings" aria-label="Settings">
              <IonIcon slot="icon-only" icon={settingsOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <LoadState isLoading={isLoading} isError={isError} onRetry={retry} empty={empty}>
          <div className="page event-list">
            <IonButton expand="block" routerLink="/new">
              Create an event
            </IonButton>
            <NotifyCard />
            <EventLinks title="Happening now" events={happening} />
            <EventLinks title="Coming up" events={upcoming} />
            <EventLinks title="Past" events={over} />
          </div>
        </LoadState>
      </IonContent>
    </IonPage>
  );
}
