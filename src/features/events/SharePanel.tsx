import { IonButton } from '@ionic/react';
import type { HostEvent } from './eventsApi';
import { useShareInvite } from './useShareInvite';

/** `primary` is false while texting the guest list is the job at hand; the link is then the fallback. */
export function SharePanel({ event, primary = true }: { event: HostEvent; primary?: boolean }) {
  const { url, share, copy } = useShareInvite(event);
  return (
    <section className="share-panel">
      <IonButton expand="block" fill={primary ? 'solid' : 'outline'} onClick={share}>
        Send the invite
      </IonButton>
      <div>
        <IonButton fill="clear" onClick={copy}>
          Copy link
        </IonButton>
        <IonButton fill="clear" href={url} target="_blank">
          See it as a guest
        </IonButton>
      </div>
    </section>
  );
}
