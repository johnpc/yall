import { IonButton } from '@ionic/react';
import type { HostEvent } from './eventsApi';
import { useEventActions } from './useEventActions';

/** Why the invite can't be sent, in the host's words, and the way back from a cancel. */
export function ClosedNotice({ event }: { event: HostEvent }) {
  const { restore } = useEventActions();
  if (!event.canceled)
    return (
      <p className="muted event-closed">
        This event has ended, so the link no longer takes replies.
      </p>
    );
  return (
    <section className="event-closed">
      <p className="muted">
        Guests who open the link see that it’s canceled. Bring it back to take replies again.
      </p>
      <IonButton onClick={() => restore(event)}>Bring event back</IonButton>
    </section>
  );
}
