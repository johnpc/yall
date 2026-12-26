import { IonButton, IonTextarea } from '@ionic/react';
import { useState } from 'react';
import { Field } from '../../components/Field';
import type { HostEvent } from './eventsApi';
import { useUpdateEvent } from './useEvents';

/** A bare address gets its https://; anything typed as a link is kept as typed. */
const asLink = (text: string): string => {
  const trimmed = text.trim();
  return trimmed && !/^[a-z]+:/i.test(trimmed) ? `https://${trimmed}` : trimmed;
};

/** Once it's over, the invite can carry a thank-you and a link to the photos. */
export function AfterParty({ event }: { event: HostEvent }) {
  const [afterNote, setNote] = useState(event.afterNote);
  const [afterLink, setLink] = useState(event.afterLink);
  const update = useUpdateEvent();
  const change = { afterNote: afterNote.trim(), afterLink: asLink(afterLink) };
  const changed = change.afterNote !== event.afterNote || change.afterLink !== event.afterLink;
  return (
    <form
      className="after-party"
      onSubmit={(submit) => {
        submit.preventDefault();
        update.mutate({ id: event.id, change });
      }}
    >
      <h2>After the party</h2>
      <p className="muted">Guests who open the invite now see this where the reply buttons were.</p>
      <IonTextarea
        className="field"
        fill="solid"
        label="A note for everyone"
        labelPlacement="stacked"
        placeholder="Thanks for coming!"
        autoGrow
        maxlength={500}
        value={afterNote}
        onIonInput={(input) => setNote(input.detail.value ?? '')}
      />
      {/* Not type="url": the browser would refuse a bare address that asLink completes. */}
      <Field
        label="A link (photos, a recap…)"
        inputmode="url"
        autocapitalize="off"
        placeholder="https://"
        value={afterLink}
        onChange={setLink}
      />
      <IonButton type="submit" fill="outline" disabled={!changed || update.isPending}>
        Save
      </IonButton>
      {update.isError && (
        <p className="muted" role="alert">
          Couldn’t save that. Try again.
        </p>
      )}
    </form>
  );
}
