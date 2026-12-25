import { Field } from '../../components/Field';
import type { Mode, useSignInForm } from './useSignInForm';

type SignInFieldsProps = Pick<ReturnType<typeof useSignInForm>, 'mode' | 'fields' | 'change'>;

const NEEDS_EMAIL: Mode[] = ['signUp', 'signIn', 'forgot'];
const NEEDS_CODE: Mode[] = ['confirm', 'reset'];
const NEEDS_PASSWORD: Mode[] = ['signUp', 'signIn', 'reset'];

/** Only the fields the current step asks for. */
export function SignInFields({ mode, fields, change }: SignInFieldsProps) {
  const isNewPassword = mode !== 'signIn';
  return (
    <>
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
      {NEEDS_EMAIL.includes(mode) && (
        <Field
          label="Email"
          type="email"
          value={fields.email}
          onChange={change('email')}
          autocomplete="email"
          required
        />
      )}
      {NEEDS_CODE.includes(mode) && (
        <Field
          label="Code"
          inputmode="numeric"
          value={fields.code}
          onChange={change('code')}
          autocomplete="one-time-code"
          required
        />
      )}
      {NEEDS_PASSWORD.includes(mode) && (
        <Field
          label={mode === 'reset' ? 'New password' : 'Password'}
          type="password"
          value={fields.password}
          onChange={change('password')}
          helperText={
            isNewPassword
              ? '8 or more characters, with upper and lower case, a number and a symbol'
              : undefined
          }
          minlength={8}
          autocomplete={isNewPassword ? 'new-password' : 'current-password'}
          required
        />
      )}
    </>
  );
}
