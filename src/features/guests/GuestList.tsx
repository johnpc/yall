import { IonButton, IonIcon } from '@ionic/react';
import { chatbubbleOutline, closeOutline } from 'ionicons/icons';
import { coming, rosterStatus, waitingOn, type RosterStatus } from '../../../shared/roster';
import { eventPhase, isOpen } from '../../../shared/phase';
import { showToast } from '../../lib/toast';
import type { HostEvent } from '../events/eventsApi';
import { AddGuest } from './AddGuest';
import { textMany, textOne, MESSAGES } from './texts';
import { useGuests, useRemoveGuest } from './useGuests';
import './GuestList.css';

const STATUS: Record<RosterStatus, string> = {
  going: 'Going',
  maybe: 'Maybe',
  no: 'Can’t go',
  none: 'No reply yet',
};

/** Opens Messages when the phone can; otherwise the text is copied to paste anywhere. */
async function send(link: string, fallback: string): Promise<void> {
  if (link) window.location.assign(link);
  else {
    await navigator.clipboard.writeText(fallback);
    showToast('Message copied. Paste it into a text.');
  }
}

/** Who the host invited, where each stands, and one tap to text them. */
export function GuestList({ event }: { event: HostEvent }) {
  const { guests } = useGuests(event.id);
  const remove = useRemoveGuest();
  const open = isOpen(eventPhase(event, new Date()));
  const waiting = waitingOn(guests, event.rsvps);
  const attending = coming(guests, event.rsvps);
  return (
    <section className="guest-list">
      <h2>Guest list</h2>
      {guests.length > 0 && (
        <ul>
          {guests.map((guest) => {
            const status = rosterStatus(guest, event.rsvps);
            return (
              <li key={guest.id}>
                <div>
                  <strong>{guest.name}</strong>
                  <span className={`roster-status roster-${status}`}>{STATUS[status]}</span>
                </div>
                {open && (
                  <IonButton
                    fill="clear"
                    size="small"
                    aria-label={`Text ${guest.name}`}
                    onClick={() => void send(textOne(event, guest), MESSAGES.invite(event, guest))}
                  >
                    <IonIcon slot="icon-only" icon={chatbubbleOutline} />
                  </IonButton>
                )}
                <IonButton
                  fill="clear"
                  size="small"
                  aria-label={`Remove ${guest.name} from the list`}
                  onClick={() => remove.mutate(guest)}
                >
                  <IonIcon slot="icon-only" icon={closeOutline} />
                </IonButton>
              </li>
            );
          })}
        </ul>
      )}
      {open && <AddGuest eventId={event.id} />}
      {open && guests.length > 0 && (
        <div className="guest-texts">
          <IonButton
            fill="outline"
            disabled={!waiting.length}
            onClick={() =>
              void send(textMany(waiting, MESSAGES.nudge(event)), MESSAGES.nudge(event))
            }
          >
            Nudge {waiting.length} who haven’t replied
          </IonButton>
          <IonButton
            fill="outline"
            disabled={!attending.length}
            onClick={() =>
              void send(textMany(attending, MESSAGES.reminder(event)), MESSAGES.reminder(event))
            }
          >
            Remind {attending.length} who are coming
          </IonButton>
        </div>
      )}
    </section>
  );
}
