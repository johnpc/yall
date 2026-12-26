import { IonButton } from '@ionic/react';
import { coming, waitingOn } from '../../../shared/roster';
import { eventPhase, isOpen } from '../../../shared/phase';
import type { HostEvent } from '../events/eventsApi';
import { AddGuest } from './AddGuest';
import { GuestRow } from './GuestRow';
import { sendText } from './sendText';
import { ShortcutHint, TextEveryone } from './TextEveryone';
import { textMany, MESSAGES } from './texts';
import { useGuests } from './useGuests';
import { useTextedReturn } from './useTextedReturn';
import './GuestList.css';

/** Who the host invited, where each stands, and one tap to text them. */
export function GuestList({ event }: { event: HostEvent }) {
  const { guests, isLoading } = useGuests(event.id);
  useTextedReturn();
  const open = isOpen(eventPhase(event, new Date()));
  // A closed event with no list has nothing to say here.
  if (!open && guests.length === 0) return null;
  const waiting = waitingOn(guests, event.rsvps);
  const attending = coming(guests, event.rsvps);
  const nudge = () =>
    void sendText(textMany(waiting, MESSAGES.nudge(event)), MESSAGES.nudge(event));
  const remind = () =>
    void sendText(textMany(attending, MESSAGES.reminder(event)), MESSAGES.reminder(event));
  return (
    <section className="guest-list">
      <h2>Guest list</h2>
      {open && guests.length > 0 && (
        <div className="guest-actions">
          <TextEveryone event={event} guests={guests} />
          <IonButton
            size="small"
            fill="outline"
            disabled={!waiting.length}
            aria-label={`Nudge ${waiting.length} who haven’t replied`}
            onClick={nudge}
          >
            Nudge {waiting.length}
          </IonButton>
          <IonButton
            size="small"
            fill="outline"
            disabled={!attending.length}
            aria-label={`Remind ${attending.length} who are coming`}
            onClick={remind}
          >
            Remind {attending.length}
          </IonButton>
        </div>
      )}
      {open && guests.length > 0 && <ShortcutHint event={event} guests={guests} />}
      {guests.length > 0 && (
        <ul>
          {guests.map((guest) => (
            <GuestRow key={guest.id} event={event} guest={guest} open={open} />
          ))}
        </ul>
      )}
      {open && !isLoading && <AddGuest eventId={event.id} collapsed={guests.length > 0} />}
    </section>
  );
}
