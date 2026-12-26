import { IonButton, IonContent, IonPage } from '@ionic/react';
import { useConnect } from './useConnect';
import './ConnectPage.css';

/** Where a host lands from Claude: what it will be able to do, and yes or no. */
export function ConnectPage() {
  const { appName, email, answer, isBusy, problem } = useConnect();
  return (
    <IonPage>
      <IonContent>
        {appName ? (
          <div className="page connect">
            <h1>Let {appName} manage your events?</h1>
            <p>
              You’re signed in as {email}. If you allow it, {appName} can:
            </p>
            <ul>
              <li>Create, change and cancel your events</li>
              <li>See who replied, how many they’re bringing, and their notes to you</li>
            </ul>
            <p>
              It can’t delete events, message your guests, or see your password. You can disconnect
              it any time in Settings.
            </p>
            {problem && <p role="alert">{problem}</p>}
            <IonButton expand="block" disabled={isBusy} onClick={() => answer(true)}>
              Allow
            </IonButton>
            <IonButton expand="block" fill="clear" disabled={isBusy} onClick={() => answer(false)}>
              Don’t allow
            </IonButton>
          </div>
        ) : (
          <div className="page connect">
            <h1>This connection link isn’t right</h1>
            <p>Go back to the app you came from and start connecting again.</p>
            <IonButton expand="block" routerLink="/">
              Go to your events
            </IonButton>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
}
