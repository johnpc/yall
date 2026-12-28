import { answerRow, type HostAnswer } from '../../src/features/events/answerRow';
import type { HostRsvp } from '../../src/features/events/eventsApi';
import { ask } from './eventsApi';

export const removeRsvp = async ({ eventId, id }: HostRsvp) =>
  void (await ask({ op: 'removeReply', eventId, id }));

export const answerFor = async (answer: HostAnswer) =>
  void (await ask({ op: 'answerFor', reply: answerRow(answer) }));
