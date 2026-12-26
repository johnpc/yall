import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonLabel,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { ConnectClaude } from '../connect/ConnectClaude';
import { useSettings } from './useSettings';
import './SettingsPage.css';

const LABELS = { system: 'System', light: 'Light', dark: 'Dark' } as const;

export function SettingsPage() {
  const {
    appearance,
    appearances,
    chooseAppearance,
    email,
    signOut,
    deleteAccount,
    isErasing,
    eraseError,
  } = useSettings();
  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/" text="Events" />
          </IonButtons>
          <IonTitle>Settings</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="page settings">
          <section>
            <h2>Appearance</h2>
            <IonSegment
              value={appearance}
              onIonChange={(event) => chooseAppearance(event.detail.value)}
            >
              {appearances.map((option) => (
                <IonSegmentButton key={option} value={option}>
                  <IonLabel>{LABELS[option]}</IonLabel>
                </IonSegmentButton>
              ))}
            </IonSegment>
          </section>
          <ConnectClaude />
          <section>
            <h2>Account</h2>
            <p>{email}</p>
            <IonButton fill="outline" onClick={signOut}>
              Sign out
            </IonButton>
          </section>
          <section>
            <h2>Delete account</h2>
            <p className="muted">
              Deletes every event you made, every reply to them, your guest lists, and your sign-in.
            </p>
            <IonButton fill="clear" color="danger" disabled={isErasing} onClick={deleteAccount}>
              Delete account
            </IonButton>
            {eraseError && (
              <p className="muted" role="alert">
                {eraseError}
              </p>
            )}
          </section>
        </div>
      </IonContent>
    </IonPage>
  );
}
