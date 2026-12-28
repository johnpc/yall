import { IonButton, IonIcon } from '@ionic/react';
import { closeOutline } from 'ionicons/icons';
import { byHost } from '../../../shared/hostAnswer';
import { repliesAs } from '../../../shared/headcount';
import type { RosterStatus } from '../../../shared/roster';
import type { HostEvent } from '../events/eventsApi';
import { companions } from './companions';
import { TextButton, TextedMark } from './GuestTexting';
import type { PersonRow as Row } from './rows';
import { canAnswerFor, useAnswerFor } from './useAnswerFor';
import { useRemovePerson } from './useRemovePerson';

const STATUS: Record<RosterStatus, string> = {
  going: 'Going',
  maybe: 'Maybe',
  no: 'Can’t go',
  none: 'No reply yet',
};

/** Who brings them, or who they bring. */
function party(row: Row, event: HostEvent): string {
  if (row.via) return `${row.via} replied for them`;
  if (row.reply && byHost(row.reply)) return 'You answered for them';
  return row.reply ? companions(row.reply, event.rsvps) : '';
}

/** One person: where they stand, who they come with, what they said, and a tap to text them. */
export function PersonRow({ event, row, open }: { event: HostEvent; row: Row; open: boolean }) {
  const remove = useRemovePerson();
  const answerFor = useAnswerFor(event);
  const { name, status, guest, reply } = row;
  // The host's own answer for someone isn't a second reply from them.
  const times = reply
    ? repliesAs(
        event.rsvps.filter((r) => !byHost(r)),
        reply.name,
      )
    : 0;
  return (
    <li>
      <div>
        <strong>{name}</strong>
        <span className={`roster-status roster-${status}`}>{STATUS[status]}</span>
        {party(row, event) && <span className="muted roster-party">{party(row, event)}</span>}
        {reply?.note && <p className="roster-note">{reply.note}</p>}
        {times > 1 && (
          <p className="muted reply-again">
            Replied {times} times, likely from another device. This is the latest.
          </p>
        )}
        {open && guest && (
          <div className="row-tools">
            {status === 'none' && <TextedMark event={event} guest={guest} />}
            {canAnswerFor(row) && (
              <button type="button" className="texted answer-for" onClick={() => answerFor(row)}>
                {reply ? 'Change their RSVP' : 'Set their RSVP'}
              </button>
            )}
          </div>
        )}
      </div>
      {open && guest && <TextButton event={event} guest={guest} />}
      <IonButton
        fill="clear"
        size="small"
        aria-label={`Remove ${name}`}
        onClick={() => remove(row)}
      >
        <IonIcon slot="icon-only" icon={closeOutline} />
      </IonButton>
    </li>
  );
}
