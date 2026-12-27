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
import { eventPhase, isOpen } from '../../../shared/phase';
import { untexted } from '../../../shared/roster';
import { canTextEveryone } from '../guests/batch';
import { GuestActions } from '../guests/GuestActions';
import { GuestList } from '../guests/GuestList';
import { useGuests } from '../guests/useGuests';
import { bannerUrl } from '../../lib/inviteLink';
import { AfterParty } from './AfterParty';
import { ClosedNotice } from './ClosedNotice';
import type { HostEvent } from './eventsApi';
import { InviteCard } from './InviteCard';
import { MoreActions } from './MoreActions';
import { ReplyTotals } from './ReplyTotals';
import { SharePanel } from './SharePanel';
import { eventWhen, PHASE_LABELS } from './summary';
import { useEvent } from './useEvents';
import './EventPage.css';

function EventDetail({ event }: { event: HostEvent }) {
  const phase = eventPhase(event, new Date());
  const open = isOpen(phase);
  const { guests } = useGuests(event.id);
  // While invites still have to go out to the list, texting them is the job; the link steps back.
  const texting = open && canTextEveryone() && untexted(guests, event.rsvps).length > 0;
  const fresh = event.rsvps.length === 0;
  const share = open ? (
    <SharePanel event={event} primary={!texting} />
  ) : (
    <ClosedNotice event={event} />
  );
  return (
    <div className="page event-page">
      <InviteCard
        theme={event.theme}
        banner={bannerUrl(event.bannerKey)}
        title={event.title}
        when={eventWhen(event)}
      >
        {PHASE_LABELS[phase] && <strong>{PHASE_LABELS[phase]}</strong>}
      </InviteCard>
      {fresh && share}
      <div className="event-people">
        <ReplyTotals event={event} />
        {open && <GuestActions event={event} />}
        <GuestList event={event} />
      </div>
      {!fresh && share}
      {phase === 'over' && <AfterParty event={event} />}
      <MoreActions event={event} />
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
