import { IonButton, IonToggle } from '@ionic/react';
import { Field } from '../../components/Field';
import { DetailsField } from './DetailsField';
import type { HostEvent } from './eventsApi';
import { bannerUrl } from '../../lib/inviteLink';
import { InviteCard } from './InviteCard';
import { LookFields } from './LookFields';
import { PlaceFields } from './PlaceFields';
import { eventWhen } from './summary';
import { detailsFrom, draftProblem } from './draft';
import { useEventEditor } from './useEventEditor';
import './EventForm.css';

interface FormProps {
  event?: HostEvent;
  /** Start from `event` but make a new one: four weeks on, guest list and all. */
  next?: boolean;
}

export function EventForm({ event: original, next = false }: FormProps) {
  const { draft, change, save, problem, isSaving } = useEventEditor(original, next);
  const isTimed = draftProblem({ ...draft, title: 'x', hostName: 'x' }) === '';
  return (
    <form
      className="page event-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <InviteCard
        theme={draft.theme}
        banner={bannerUrl(draft.bannerKey)}
        title={draft.title || 'Your event'}
        when={isTimed ? eventWhen(detailsFrom(draft, next ? undefined : original)) : 'Pick a time'}
      />
      <Field
        label="Event name"
        value={draft.title}
        onChange={change('title')}
        maxlength={80}
        placeholder="Sunday supper"
      />
      <LookFields draft={draft} change={change} />
      <Field
        label="Hosted by"
        value={draft.hostName}
        onChange={change('hostName')}
        maxlength={60}
      />
      <div className="event-times">
        <Field
          label="Starts"
          type="datetime-local"
          value={draft.starts}
          onChange={change('starts')}
        />
        <Field label="Ends" type="datetime-local" value={draft.ends} onChange={change('ends')} />
      </div>
      <PlaceFields draft={draft} change={change} />
      <DetailsField draft={draft} change={change} />
      <IonToggle
        checked={draft.showGuestList}
        onIonChange={(event) => change('showGuestList')(event.detail.checked)}
        justify="space-between"
      >
        Guests can see the guest list
      </IonToggle>
      {problem && <p role="alert">{problem}</p>}
      <IonButton type="submit" expand="block" disabled={isSaving}>
        {original && !next ? 'Save changes' : 'Create event'}
      </IonButton>
    </form>
  );
}
