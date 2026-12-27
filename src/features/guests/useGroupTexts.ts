import { coming, waitingOn } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import { sendText } from './sendText';
import { MESSAGES, textMany } from './texts';
import { useGuests } from './useGuests';

/** One group text to everyone still to answer, or to everyone coming. */
export function useGroupTexts(event: HostEvent) {
  const { guests } = useGuests(event.id);
  const waiting = waitingOn(guests, event.rsvps);
  const attending = coming(guests, event.rsvps);
  const nudge = () =>
    void sendText(textMany(waiting, MESSAGES.nudge(event)), MESSAGES.nudge(event));
  const remind = () =>
    void sendText(textMany(attending, MESSAGES.reminder(event)), MESSAGES.reminder(event));
  return { waiting: waiting.length, attending: attending.length, nudge, remind };
}
