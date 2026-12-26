import { IonButton } from '@ionic/react';
import type { ChangeDraft, Draft } from './draft';
import { MuseButton } from './MuseButton';
import { ThemePicker } from './ThemePicker';
import { useBannerMuse } from './useMuse';

/** The colours, and a banner drawn in them if the host wants one. */
export function LookFields({ draft, change }: { draft: Draft; change: ChangeDraft }) {
  const muse = useBannerMuse(draft, change);
  return (
    <section className="field-group">
      <ThemePicker value={draft.theme} onChange={change('theme')} />
      <MuseButton
        label={draft.bannerKey ? 'Draw another' : 'Draw a banner'}
        busyLabel="Drawing, about 10 seconds"
        muse={muse}
      >
        {draft.bannerKey && (
          <IonButton fill="clear" size="small" onClick={() => change('bannerKey')('')}>
            Remove banner
          </IonButton>
        )}
      </MuseButton>
    </section>
  );
}
