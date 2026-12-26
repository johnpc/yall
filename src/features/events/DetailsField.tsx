import { IonButton, IonTextarea } from '@ionic/react';
import type { ChangeDraft, Draft } from './draft';
import { MuseButton } from './MuseButton';
import { useDetailsMuse } from './useMuse';

/** The blurb guests read, typed or written by the muse. */
export function DetailsField({ draft, change }: { draft: Draft; change: ChangeDraft }) {
  const muse = useDetailsMuse(draft, change);
  return (
    <section className="field-group">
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
      <MuseButton
        label={draft.description ? 'Rewrite the details' : 'Write the details'}
        busyLabel="Writing"
        muse={muse}
      >
        {muse.hasOwn && (
          <IonButton fill="clear" size="small" onClick={muse.restore}>
            Put mine back
          </IonButton>
        )}
      </MuseButton>
    </section>
  );
}
