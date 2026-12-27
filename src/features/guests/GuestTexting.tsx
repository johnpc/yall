import { IonButton, IonIcon } from '@ionic/react';
import { chatbubbleOutline, checkmarkCircle, ellipseOutline } from 'ionicons/icons';
import type { HostEvent } from '../events/eventsApi';
import type { HostGuest } from './guestsApi';
import { useTextGuest } from './useTextGuest';

const day = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

interface Props {
  event: HostEvent;
  guest: HostGuest;
}

/** Whether the invite went out to them, which the host can set by hand. */
export function TextedMark({ event, guest }: Props) {
  const { toggle } = useTextGuest(event, guest);
  return (
    <button
      type="button"
      className={guest.textedAt ? 'texted is-texted' : 'texted'}
      aria-pressed={Boolean(guest.textedAt)}
      onClick={toggle}
    >
      <IonIcon icon={guest.textedAt ? checkmarkCircle : ellipseOutline} aria-hidden="true" />
      {guest.textedAt ? `Texted ${day(guest.textedAt)}` : 'Mark texted'}
    </button>
  );
}

/** One tap to text them their own link. */
export function TextButton({ event, guest }: Props) {
  const { text } = useTextGuest(event, guest);
  return (
    <IonButton fill="clear" size="small" aria-label={`Text ${guest.name}`} onClick={text}>
      <IonIcon slot="icon-only" icon={chatbubbleOutline} />
    </IonButton>
  );
}
