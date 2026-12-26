import { IonButton, IonTextarea, IonToggle } from '@ionic/react';
import { Field } from '../../components/Field';
import type { HostEvent } from './eventsApi';
import { InviteCard } from './InviteCard';
import { eventWhen } from './summary';
import { detailsFrom, draftProblem } from './draft';
import { ThemePicker } from './ThemePicker';
import { useEventEditor } from './useEventEditor';
import './EventForm.css';

export function EventForm({ event: original }: { event?: HostEvent }) {
  const { draft, change, save, problem, isSaving } = useEventEditor(original);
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
        title={draft.title || 'Your event'}
        when={isTimed ? eventWhen(detailsFrom(draft, original)) : 'Pick a time'}
      />
      <ThemePicker value={draft.theme} onChange={change('theme')} />
      <Field
        label="Event name"
        value={draft.title}
        onChange={change('title')}
        maxlength={80}
        placeholder="Sunday supper"
      />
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
      <Field
        label="Place (optional)"
        value={draft.locationName}
        onChange={change('locationName')}
        maxlength={100}
        placeholder="Our place"
      />
      <Field
        label="Address (optional)"
        value={draft.address}
        onChange={change('address')}
        maxlength={200}
        autocomplete="street-address"
      />
      <Field
        label="Video call link (optional)"
        type="url"
        inputmode="url"
        value={draft.callLink}
        onChange={change('callLink')}
        maxlength={500}
        placeholder="https://"
        helperText="Guests get a Join button, and it goes in the calendar invite"
      />
      <IonTextarea
        className="field"
        fill="solid"
        label="Details (optional)"
        labelPlacement="stacked"
        helperText="Web addresses become links"
        autoGrow
        maxlength={1000}
        value={draft.description}
        onIonInput={(event) => change('description')(event.detail.value ?? '')}
      />
      <IonToggle
        checked={draft.showGuestList}
        onIonChange={(event) => change('showGuestList')(event.detail.checked)}
        justify="space-between"
      >
        Guests can see who’s going
      </IonToggle>
      {problem && <p role="alert">{problem}</p>}
      <IonButton type="submit" expand="block" disabled={isSaving}>
        {original ? 'Save changes' : 'Create event'}
      </IonButton>
    </form>
  );
}
