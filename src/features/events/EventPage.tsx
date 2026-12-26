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
import { useGuests } from '../guests/useGuests';
import { bannerUrl } from '../../lib/inviteLink';
import { AfterParty } from './AfterParty';
import type { HostEvent } from './eventsApi';
import { InviteCard } from './InviteCard';
import { GuestList } from '../guests/GuestList';
import { ReplyList } from './ReplyList';
import { SharePanel } from './SharePanel';
import { EventFooter } from './EventFooter';
import { eventWhen, PHASE_LABELS } from './summary';
import { useEvent } from './useEvents';
import './EventPage.css';

/** Why the invite can't be sent, in the host's words. */
const CLOSED_HELP = {
  canceled: 'Guests who open the link see that it’s canceled. Bring it back to take replies again.',
  over: 'This event has ended, so the link no longer takes replies.',
} as const;

function EventDetail({ event }: { event: HostEvent }) {
  const phase = eventPhase(event, new Date());
  const { guests } = useGuests(event.id);
  // While invites still have to go out to the list, texting them is the job; the link steps back.
  const texting = isOpen(phase) && canTextEveryone() && untexted(guests, event.rsvps).length > 0;
  const fresh = event.rsvps.length === 0;
  const share = isOpen(phase) ? (
    <SharePanel event={event} primary={!texting} />
  ) : (
    <p className="muted event-closed">{CLOSED_HELP[phase]}</p>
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
      <ReplyList event={event} />
      {!fresh && share}
      {phase === 'over' && <AfterParty event={event} />}
      <GuestList event={event} />
      <EventFooter event={event} />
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
