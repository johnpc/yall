import { IonButton } from '@ionic/react';
import { untexted } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import { canTextEveryone, shortcutFile, textEveryoneLink } from './batch';
import type { HostGuest } from './guestsApi';

/** One tap: everyone who hasn't had the invite gets their own text, one after the other. */
export function TextEveryone({ event, guests }: { event: HostEvent; guests: HostGuest[] }) {
  const left = untexted(guests, event.rsvps);
  if (!left.length || !canTextEveryone()) return null;
  return (
    <div className="text-everyone">
      <IonButton expand="block" href={textEveryoneLink(event, left)}>
        Text {left.length} {left.length === 1 ? 'invite' : 'invites'}
      </IonButton>
      <p className="muted">
        Each guest gets their own text, sent by the yall-texts shortcut.{' '}
        <a href={shortcutFile()} target="_blank" rel="noopener">
          Add the shortcut
        </a>{' '}
        before your first time. Already texted someone? Tap “Not texted yet” under their name.
      </p>
    </div>
  );
}
