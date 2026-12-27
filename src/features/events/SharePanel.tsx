import { IonButton, IonIcon } from '@ionic/react';
import { shareOutline } from 'ionicons/icons';
import { InviteFromContacts } from '../guests/InviteFromContacts';
import type { HostEvent } from './eventsApi';
import { useShareInvite } from './useShareInvite';

/** `primary` is false while texting the guest list is the job at hand; the link is then the fallback. */
export function SharePanel({ event, primary = true }: { event: HostEvent; primary?: boolean }) {
  const { url, share } = useShareInvite(event);
  return (
    <section className="share-panel">
      <IonButton expand="block" fill={primary ? 'solid' : 'outline'} onClick={share}>
        <IonIcon slot="start" icon={shareOutline} />
        Share invite
      </IonButton>
      <div>
        <InviteFromContacts eventId={event.id} />
        <IonButton fill="clear" href={url} target="_blank">
          See it as a guest
        </IonButton>
      </div>
    </section>
  );
}
