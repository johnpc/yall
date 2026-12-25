import { IonButton, IonContent, IonPage } from '@ionic/react';
import { Field } from '../../components/Field';
import { ThemeArt } from '../../components/ThemeArt';
import { useSignInForm, type Mode } from './useSignInForm';
import './SignInPage.css';

const COPY: Record<Mode, { title: string; action: string }> = {
  signUp: { title: 'Invites worth opening', action: 'Create account' },
  signIn: { title: 'Welcome back', action: 'Sign in' },
  forgot: { title: 'Reset your password', action: 'Email me a link' },
};

export function SignInPage() {
  const { mode, fields, change, switchTo, sentTo, submit, isSending, error } = useSignInForm();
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
            <h1>{COPY[mode].title}</h1>
            {mode === 'signUp' && <p>Create an event, text the link, watch the RSVPs roll in.</p>}
            {mode === 'signUp' && (
              <Field
                label="Your name"
                value={fields.name}
                onChange={change('name')}
                autocomplete="name"
                maxlength={60}
                required
              />
            )}
            <Field
              label="Email"
              type="email"
              value={fields.email}
              onChange={change('email')}
              autocomplete="email"
              required
            />
            {mode !== 'forgot' && (
              <Field
                label="Password"
                type="password"
                value={fields.password}
                onChange={change('password')}
                minlength={8}
                autocomplete={mode === 'signUp' ? 'new-password' : 'current-password'}
                required
              />
            )}
            {error && <p role="alert">{error}</p>}
            {sentTo && <p role="status">If {sentTo} has an account, a reset link is on its way.</p>}
            <IonButton type="submit" expand="block" disabled={isSending}>
              {COPY[mode].action}
            </IonButton>
            {mode !== 'signIn' && (
              <IonButton fill="clear" onClick={() => switchTo('signIn')}>
                I have an account
              </IonButton>
            )}
            {mode === 'signIn' && (
              <div className="sign-in-links">
                <IonButton fill="clear" onClick={() => switchTo('signUp')}>
                  Create account
                </IonButton>
                <IonButton fill="clear" onClick={() => switchTo('forgot')}>
                  Forgot password?
                </IonButton>
              </div>
            )}
          </form>
        </div>
      </IonContent>
    </IonPage>
  );
}
