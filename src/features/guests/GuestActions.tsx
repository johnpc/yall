import { IonButton } from '@ionic/react';
import { coming, waitingOn } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import { sendText } from './sendText';
import { ShortcutHint, TextEveryone } from './TextEveryone';
import { MESSAGES, textMany } from './texts';
import { useGuests } from './useGuests';
import { useTextedReturn } from './useTextedReturn';

/** Texts to the whole list: the invite to whoever hasn't had it, a nudge, a reminder. */
export function GuestActions({ event }: { event: HostEvent }) {
  const { guests } = useGuests(event.id);
  useTextedReturn();
  if (!guests.length) return null;
  const waiting = waitingOn(guests, event.rsvps);
  const attending = coming(guests, event.rsvps);
  const nudge = () =>
    void sendText(textMany(waiting, MESSAGES.nudge(event)), MESSAGES.nudge(event));
  const remind = () =>
    void sendText(textMany(attending, MESSAGES.reminder(event)), MESSAGES.reminder(event));
  return (
    <>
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
      <ShortcutHint event={event} guests={guests} />
    </>
  );
}
