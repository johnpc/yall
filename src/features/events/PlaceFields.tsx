import { Field } from '../../components/Field';
import type { ChangeDraft, Draft } from './draft';

interface PlaceFieldsProps {
  draft: Draft;
  change: ChangeDraft;
}

/** Where it is, and how to join from afar. Both optional, both allowed at once. */
export function PlaceFields({ draft, change }: PlaceFieldsProps) {
  return (
    <>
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
    </>
  );
}
