import { IonButton, IonChip, IonSpinner } from '@ionic/react';
import type { Draft } from './draft';
import { useMuse, VIBES } from './useMuse';
import './MuseBar.css';

interface MuseBarProps {
  draft: Draft;
  change: <K extends keyof Draft>(key: K) => (value: Draft[K]) => void;
}

/** Pick a vibe; the muse writes the details or draws a banner to match. */
export function MuseBar({ draft, change }: MuseBarProps) {
  const muse = useMuse(draft, change);
  return (
    <section className="muse" aria-label="Muse">
      <h2>Vibe</h2>
      <div className="muse-vibes" role="radiogroup" aria-label="Vibe">
        {VIBES.map(([id, label]) => (
          <IonChip
            key={id}
            role="radio"
            aria-checked={muse.vibe === id}
            outline={muse.vibe !== id}
            onClick={() => muse.setVibe(id)}
          >
            {label}
          </IonChip>
        ))}
      </div>
      <div className="muse-actions">
        <IonButton fill="outline" disabled={!muse.vibe || muse.isWriting} onClick={muse.write}>
          {muse.isWriting ? <IonSpinner name="dots" /> : 'Write the details'}
        </IonButton>
        <IonButton fill="outline" disabled={!muse.vibe || muse.isDrawing} onClick={muse.draw}>
          {muse.isDrawing ? <IonSpinner name="dots" /> : 'Draw a banner'}
        </IonButton>
        {draft.bannerKey && (
          <IonButton fill="clear" size="small" onClick={muse.clearBanner}>
            Back to the drawn look
          </IonButton>
        )}
      </div>
    </section>
  );
}
