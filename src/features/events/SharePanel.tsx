import { IonButton, IonIcon } from '@ionic/react';
import { shareOutline } from 'ionicons/icons';
import { InviteFromContacts } from '../guests/InviteFromContacts';
import type { HostEvent } from './eventsApi';
import { useShareInvite } from './useShareInvite';

/** `primary` is false while texting the guest list is the job at hand; the link is then the fallback. */
export function SharePanel({ event, primary = true }: { event: HostEvent; primary?: boolean }) {
  const { share } = useShareInvite(event);
  return (
    <section className="share-panel">
      <IonButton expand="block" fill={primary ? 'solid' : 'outline'} onClick={share}>
        <IonIcon slot="start" icon={shareOutline} />
        Share Invite Link
      </IonButton>
      <InviteFromContacts eventId={event.id} />
    </section>
  );
}
