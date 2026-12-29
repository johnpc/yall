import { IonItem, IonLabel, IonList } from '@ionic/react';
import { eventPhase, isOpen, timing } from '../../../shared/phase';
import { GroupTexts } from '../guests/GroupTexts';
import { useWide } from '../../lib/useWide';
import type { HostEvent } from './eventsApi';
import { useEventActions } from './useEventActions';

/** The rarer things a host does with an event, each saying what it does. Folded on the phone; open on a wide screen. */
export function MoreActions({ event }: { event: HostEvent }) {
  const { cancel, destroy } = useEventActions();
  const cancelable = !event.canceled && timing(event, new Date()) !== 'over';
  const wide = useWide();
  return (
    <details className="more-actions" open={wide}>
      <summary>More actions</summary>
      <IonList inset lines="full">
        {isOpen(eventPhase(event, new Date())) && <GroupTexts event={event} />}
        {!event.canceled && (
          <IonItem button detail routerLink={`/events/${event.id}/next`}>
            <IonLabel>
              <h3>Repeat this event</h3>
              <p>
                Opens form to create a new event with the title, guest list, start time, etc already
                filled out, with this event as the template.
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
