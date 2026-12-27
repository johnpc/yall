import type { HostEvent } from '../events/eventsApi';
import { ShortcutHint, TextEveryone } from './TextEveryone';
import { useGuests } from './useGuests';
import { useTextedReturn } from './useTextedReturn';

/** The invite to everyone on the list who hasn't had it, one text each. */
export function GuestActions({ event }: { event: HostEvent }) {
  const { guests } = useGuests(event.id);
  useTextedReturn();
  if (!guests.length) return null;
  return (
    <>
      <div className="guest-actions">
        <TextEveryone event={event} guests={guests} />
      </div>
      <ShortcutHint event={event} guests={guests} />
    </>
  );
}
