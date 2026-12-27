import type { HostEvent } from '../events/eventsApi';
import type { HostGuest } from './guestsApi';
import { sendText } from './sendText';
import { MESSAGES, textOne } from './texts';
import { useMarkTexted } from './useGuests';

/** Texting one guest their invite, and remembering (or forgetting) that it went out. */
export function useTextGuest(event: HostEvent, guest: HostGuest) {
  const mark = useMarkTexted();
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
  return { text: () => void text(), toggle: () => setTexted(!guest.textedAt) };
}
