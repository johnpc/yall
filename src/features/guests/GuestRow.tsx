import { IonButton, IonIcon } from '@ionic/react';
import { chatbubbleOutline, checkmarkCircle, closeOutline, ellipseOutline } from 'ionicons/icons';
import { rosterStatus, type RosterStatus } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import type { HostGuest } from './guestsApi';
import { sendText } from './sendText';
import { MESSAGES, textOne } from './texts';
import { useMarkTexted, useRemoveGuest } from './useGuests';

const STATUS: Record<RosterStatus, string> = {
  going: 'Going',
  maybe: 'Maybe',
  no: 'Can’t go',
  none: 'No reply yet',
};

const day = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/** One invited guest: where they stand, whether they've been texted, and a tap to text them. */
export function GuestRow({
  event,
  guest,
  open,
}: {
  event: HostEvent;
  guest: HostGuest;
  open: boolean;
}) {
  const remove = useRemoveGuest();
  const mark = useMarkTexted();
  const status = rosterStatus(guest, event.rsvps);
  const setTexted = (texted: boolean) =>
    mark.mutate({
      eventId: event.id,
      ids: [guest.id],
      textedAt: texted ? new Date().toISOString() : null,
    });
  const text = async () => {
    // A copied message hasn't gone anywhere yet; the host marks that one themselves.
    if (await sendText(textOne(event, guest), MESSAGES.invite(event, guest))) setTexted(true);
  };
  return (
    <li>
      <div>
        <strong>{guest.name}</strong>
        <span className={`roster-status roster-${status}`}>{STATUS[status]}</span>
        {open && (
          <button
            type="button"
            className={guest.textedAt ? 'texted is-texted' : 'texted'}
            aria-pressed={Boolean(guest.textedAt)}
            onClick={() => setTexted(!guest.textedAt)}
          >
            <IonIcon icon={guest.textedAt ? checkmarkCircle : ellipseOutline} aria-hidden="true" />
            {guest.textedAt ? `Texted ${day(guest.textedAt)}` : 'Mark texted'}
          </button>
        )}
      </div>
      {open && (
        <IonButton
          fill="clear"
          size="small"
          aria-label={`Text ${guest.name}`}
          onClick={() => void text()}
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
}
