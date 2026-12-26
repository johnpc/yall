import { IonButton, IonContent, IonPage } from '@ionic/react';
import { ThemeArt } from '../../components/ThemeArt';
import { AppleButton } from './AppleButton';
import { SignInFields } from './SignInFields';
import { useSignInForm, type Mode } from './useSignInForm';
import './SignInPage.css';

const COPY: Record<Mode, { title: string; hint: string; action: string }> = {
  signUp: {
    title: 'Invites worth opening',
    hint: 'Create an event, text the link, watch the RSVPs roll in.',
    action: 'Create account',
  },
  confirm: {
    title: 'Check your email',
    hint: 'Enter the code we just sent you.',
    action: 'Confirm',
  },
  signIn: { title: 'Welcome back', hint: '', action: 'Sign in' },
  forgot: {
    title: 'Reset your password',
    hint: 'We’ll email you a code.',
    action: 'Email me a code',
  },
  reset: {
    title: 'Choose a new password',
    hint: 'Enter the code we just emailed you.',
    action: 'Save password',
  },
};

const OFFERS_APPLE: Mode[] = ['signUp', 'signIn'];

export function SignInPage() {
  const { mode, fields, change, switchTo, submit, isSending, error } = useSignInForm();
  const { title, hint, action } = COPY[mode];
  return (
    <IonPage>
      <IonContent>
        <div className="sign-in">
          <ThemeArt theme="supper" />
          <form
            className="page"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            <h1>{title}</h1>
            {hint && <p>{hint}</p>}
            {OFFERS_APPLE.includes(mode) && <AppleButton />}
            <SignInFields mode={mode} fields={fields} change={change} />
            {error && <p role="alert">{error}</p>}
            <IonButton type="submit" expand="block" disabled={isSending}>
              {action}
            </IonButton>
            {mode === 'signIn' ? (
              <div className="sign-in-links">
                <IonButton fill="clear" onClick={() => switchTo('signUp')}>
                  Create account
                </IonButton>
                <IonButton fill="clear" onClick={() => switchTo('forgot')}>
                  Forgot password?
                </IonButton>
              </div>
            ) : (
              <IonButton fill="clear" onClick={() => switchTo('signIn')}>
                I have an account
              </IonButton>
            )}
          </form>
        </div>
      </IonContent>
    </IonPage>
  );
}
