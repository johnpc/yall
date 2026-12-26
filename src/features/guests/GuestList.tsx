import { IonButton } from '@ionic/react';
import { coming, waitingOn } from '../../../shared/roster';
import { eventPhase, isOpen } from '../../../shared/phase';
import type { HostEvent } from '../events/eventsApi';
import { AddGuest } from './AddGuest';
import { GuestRow } from './GuestRow';
import { sendText } from './sendText';
import { TextEveryone } from './TextEveryone';
import { textMany, MESSAGES } from './texts';
import { useGuests } from './useGuests';
import { useTextedReturn } from './useTextedReturn';
import './GuestList.css';

/** Who the host invited, where each stands, and one tap to text them. */
export function GuestList({ event }: { event: HostEvent }) {
  const { guests } = useGuests(event.id);
  useTextedReturn();
  const open = isOpen(eventPhase(event, new Date()));
  const waiting = waitingOn(guests, event.rsvps);
  const attending = coming(guests, event.rsvps);
  return (
    <section className="guest-list">
      <h2>Guest list</h2>
      {guests.length > 0 && (
        <ul>
          {guests.map((guest) => (
            <GuestRow key={guest.id} event={event} guest={guest} open={open} />
          ))}
        </ul>
      )}
      {open && <TextEveryone event={event} guests={guests} />}
      {open && <AddGuest eventId={event.id} />}
      {open && guests.length > 0 && (
        <div className="guest-texts">
          <IonButton
            fill="outline"
            disabled={!waiting.length}
            onClick={() =>
              void sendText(textMany(waiting, MESSAGES.nudge(event)), MESSAGES.nudge(event))
            }
          >
            Nudge {waiting.length} who haven’t replied
          </IonButton>
          <IonButton
            fill="outline"
            disabled={!attending.length}
            onClick={() =>
              void sendText(textMany(attending, MESSAGES.reminder(event)), MESSAGES.reminder(event))
            }
          >
            Remind {attending.length} who are coming
          </IonButton>
        </div>
      )}
    </section>
  );
}
