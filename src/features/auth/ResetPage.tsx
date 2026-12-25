import { IonButton, IonContent, IonPage } from '@ionic/react';
import { Field } from '../../components/Field';
import { useResetForm } from './useResetForm';

export function ResetPage() {
  const { password, setPassword, submit, isSending, error, hasToken } = useResetForm();
  return (
    <IonPage>
      <IonContent>
        <form
          className="page sign-in-reset"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <h1>Choose a new password</h1>
          <Field
            label="New password"
            type="password"
            value={password}
            onChange={setPassword}
            minlength={8}
            autocomplete="new-password"
            required
          />
          {!hasToken && (
            <p role="alert">This reset link is incomplete. Open it again from your email.</p>
          )}
          {error && <p role="alert">{error}</p>}
          <IonButton type="submit" expand="block" disabled={isSending || !hasToken}>
            Save password
          </IonButton>
        </form>
      </IonContent>
    </IonPage>
  );
}
