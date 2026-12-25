import { IonButton, IonSpinner } from '@ionic/react';
import type { ReactNode } from 'react';
import './LoadState.css';

interface LoadStateProps {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Shown when loading finished and there is nothing to list. */
  empty?: ReactNode;
  children: ReactNode;
}

/** The four outcomes of a fetch: loading, failed, empty, ready. */
export function LoadState({ isLoading, isError, onRetry, empty, children }: LoadStateProps) {
  if (isError) {
    return (
      <div className="load-state" role="alert">
        <h2>Couldn’t load this</h2>
        <p>Check your connection, then try again.</p>
        <IonButton onClick={onRetry}>Try again</IonButton>
      </div>
    );
  }
  if (isLoading) {
    return (
      <div className="load-state">
        <IonSpinner aria-label="Loading" />
      </div>
    );
  }
  return empty ? <div className="load-state">{empty}</div> : children;
}
