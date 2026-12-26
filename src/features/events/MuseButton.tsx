import { IonButton, IonIcon, IonSpinner } from '@ionic/react';
import { sparklesOutline } from 'ionicons/icons';
import type { ReactNode } from 'react';
import './MuseButton.css';

interface MuseButtonProps {
  label: string;
  busyLabel: string;
  muse: { start: () => void; isBusy: boolean; problem: string };
  /** A way back from what the muse made. */
  children?: ReactNode;
}

/** Has the muse make something, right beside the thing it makes. */
export function MuseButton({ label, busyLabel, muse, children }: MuseButtonProps) {
  return (
    <div className="muse">
      <div className="muse-actions">
        <IonButton fill="outline" size="small" disabled={muse.isBusy} onClick={muse.start}>
          {muse.isBusy ? (
            <IonSpinner slot="start" name="dots" />
          ) : (
            <IonIcon slot="start" icon={sparklesOutline} aria-hidden="true" />
          )}
          {muse.isBusy ? busyLabel : label}
        </IonButton>
        {!muse.isBusy && children}
      </div>
      {muse.problem && <p role="alert">{muse.problem}</p>}
    </div>
  );
}
