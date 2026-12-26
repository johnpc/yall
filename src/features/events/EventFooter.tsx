import { IonButton } from '@ionic/react';
import { timing } from '../../../shared/phase';
import type { HostEvent } from './eventsApi';
import { useEventActions } from './useEventActions';

/** What else a host can do with an event: repeat it, cancel or bring it back, delete it. */
export function EventFooter({ event }: { event: HostEvent }) {
  const { cancel, restore, destroy } = useEventActions();
  return (
    <footer>
      {!event.canceled && (
        <IonButton fill="clear" routerLink={`/events/${event.id}/next`}>
          Make the next one
        </IonButton>
      )}
      {timing(event, new Date()) !== 'over' && (
        <IonButton
          fill={event.canceled ? 'solid' : 'clear'}
          onClick={() => (event.canceled ? restore(event) : cancel(event))}
        >
          {event.canceled ? 'Bring event back' : 'Cancel event'}
        </IonButton>
      )}
      <IonButton fill="clear" color="danger" onClick={() => destroy(event)}>
        Delete event
      </IonButton>
    </footer>
  );
}
