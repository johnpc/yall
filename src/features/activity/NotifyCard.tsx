import { IonButton } from '@ionic/react';
import { usePushPermission } from './usePush';
import './NotifyCard.css';

/** Offers notifications until the host has answered iOS's question; `help` also covers a no. */
export function NotifyCard({ help = false }: { help?: boolean }) {
  const { permission, ask } = usePushPermission();
  if (permission === 'ask')
    return (
      <section className="notify-card">
        <p>Hear about each reply the moment it comes in.</p>
        <IonButton fill="outline" onClick={ask}>
          Notify me
        </IonButton>
      </section>
    );
  if (permission === 'off' && help)
    return (
      <p className="muted">
        Notifications are off. Turn them on in the Settings app, under Notifications, then yall.
      </p>
    );
  return null;
}
