import { draftFrom, moveStart, type Draft } from './draft';
import type { EventDetails } from './eventsApi';
import { toLocalInput } from './localTime';

const FOUR_WEEKS = 28 * 24 * 3_600_000;

/** The same event again, four weeks on: same weekday, same hour, same everything else. */
export const nextDraft = (event: EventDetails): Draft => {
  const draft = draftFrom(event);
  return moveStart(draft, toLocalInput(new Date(Date.parse(draft.starts) + FOUR_WEEKS)));
};
