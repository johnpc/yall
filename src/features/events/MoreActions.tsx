import { IonItem, IonLabel, IonList } from '@ionic/react';
import { timing } from '../../../shared/phase';
import type { HostEvent } from './eventsApi';
import { useEventActions } from './useEventActions';

/** The rarer things a host does with an event, each saying what it does. Folded away. */
export function MoreActions({ event }: { event: HostEvent }) {
  const { cancel, destroy } = useEventActions();
  const cancelable = !event.canceled && timing(event, new Date()) !== 'over';
  return (
    <details className="more-actions">
      <summary>More actions</summary>
      <IonList inset lines="full">
        {!event.canceled && (
          <IonItem button detail routerLink={`/events/${event.id}/next`}>
            <IonLabel>
              <h3>Repeat this event</h3>
              <p>
                A new event four weeks later, same day and time, with this guest list. Replies start
                fresh.
              </p>
            </IonLabel>
          </IonItem>
        )}
        {cancelable && (
          <IonItem button detail={false} onClick={() => cancel(event)}>
            <IonLabel>
              <h3>Cancel event</h3>
              <p>The invite stays up and says it’s off. You can bring it back.</p>
            </IonLabel>
          </IonItem>
        )}
        <IonItem button detail={false} onClick={() => destroy(event)}>
          <IonLabel color="danger">
            <h3>Delete event</h3>
            <p>Gone for good: the link stops working and every reply is erased.</p>
          </IonLabel>
        </IonItem>
      </IonList>
    </details>
  );
}
