import { IonButton } from '@ionic/react';
import type { HostEvent } from './eventsApi';
import { useShareInvite } from './useShareInvite';

export function SharePanel({ event }: { event: HostEvent }) {
  const { url, share, copy } = useShareInvite(event);
  return (
    <section className="share-panel">
      <IonButton expand="block" onClick={share}>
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
