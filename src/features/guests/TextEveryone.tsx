import { IonButton } from '@ionic/react';
import { untexted } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import { canTextEveryone, shortcutFile, shortcutHasRun, textEveryoneLink } from './batch';
import type { HostGuest } from './guestsApi';

interface Props {
  event: HostEvent;
  guests: HostGuest[];
}

/** One tap: everyone who hasn't had the invite gets their own text, one after the other. */
export function TextEveryone({ event, guests }: Props) {
  const left = untexted(guests, event.rsvps);
  if (!left.length || !canTextEveryone()) return null;
  return (
    <IonButton size="small" href={textEveryoneLink(event, left)}>
      Text {left.length} {left.length === 1 ? 'invite' : 'invites'}
    </IonButton>
  );
}

/** One line on how texting everyone works, until the shortcut has run once on this device. */
export function ShortcutHint({ event, guests }: Props) {
  const left = untexted(guests, event.rsvps);
  if (!left.length || !canTextEveryone() || shortcutHasRun()) return null;
  return (
    <p className="muted shortcut-hint">
      One text per guest, sent by the yall-texts shortcut.{' '}
      <a href={shortcutFile()} target="_blank" rel="noopener">
        Add the shortcut
      </a>{' '}
      before the first time.
    </p>
  );
}
