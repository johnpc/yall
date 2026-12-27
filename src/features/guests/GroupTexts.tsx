import { IonItem, IonLabel } from '@ionic/react';
import type { HostEvent } from '../events/eventsApi';
import { useGroupTexts } from './useGroupTexts';

/** Nudge and remind, as More actions rows that say who gets what. Hidden with no one to text. */
export function GroupTexts({ event }: { event: HostEvent }) {
  const { waiting, attending, nudge, remind } = useGroupTexts(event);
  const one = (n: number) => n === 1;
  return (
    <>
      {waiting > 0 && (
        <IonItem button detail={false} onClick={nudge}>
          <IonLabel>
            <h3>
              Nudge {waiting} {one(waiting) ? 'person who hasn’t' : 'people who haven’t'} replied
            </h3>
            <p>One group text to everyone on the list with no answer yet, asking them to reply.</p>
          </IonLabel>
        </IonItem>
      )}
      {attending > 0 && (
        <IonItem button detail={false} onClick={remind}>
          <IonLabel>
            <h3>
              Remind {attending} {one(attending) ? 'person who’s' : 'people who are'} coming
            </h3>
            <p>One group text to everyone going or maybe, with when and where.</p>
          </IonLabel>
        </IonItem>
      )}
    </>
  );
}
