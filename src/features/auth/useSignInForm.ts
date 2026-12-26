import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { confirmReset, confirmSignUp, requestReset, signIn, signUp } from './authApi';
import { isReturning, useFinishSignIn } from './useSession';

export type Mode = 'signUp' | 'confirm' | 'signIn' | 'forgot' | 'reset';

interface Fields {
  name: string;
  email: string;
  password: string;
  code: string;
}

const EMPTY: Fields = { name: '', email: '', password: '', code: '' };
const firstMode = (): Mode => (isReturning() ? 'signIn' : 'signUp');

/** What submitting does in each mode, and the mode that follows. Null means signed in. */
const STEPS: Record<Mode, (fields: Fields) => Promise<Mode | null>> = {
  signUp: async ({ name, email, password }) => {
    await signUp(name, email, password);
    return 'confirm';
  },
  confirm: async ({ email, code, password }) => {
    await confirmSignUp(email, code);
    await signIn(email, password);
    return null;
  },
  signIn: async ({ email, password }) => ((await signIn(email, password)) ? null : 'confirm'),
  forgot: async ({ email }) => {
    await requestReset(email);
    return 'reset';
  },
  reset: async ({ email, code, password }) => {
    await confirmReset(email, code, password);
    await signIn(email, password);
    return null;
  },
};

export function useSignInForm() {
  const finish = useFinishSignIn();
  const [mode, setMode] = useState<Mode>(firstMode);
  const [fields, setFields] = useState(EMPTY);

  const submit = useMutation({
    mutationFn: () =>
      STEPS[mode]({
        ...fields,
        name: fields.name.trim(),
        email: fields.email.trim(),
        code: fields.code.trim(),
      }),
    onSuccess: async (next) => {
      if (next) setMode(next);
      else await finish();
    },
    // The form shows its own message beside the button.
    meta: { inline: true },
  });

  const change = (field: keyof Fields) => (value: string) =>
    setFields((current) => ({ ...current, [field]: value }));
  const switchTo = (next: Mode) => {
    submit.reset();
    setFields((current) => ({ ...current, code: '' }));
    setMode(next);
  };

  return {
    mode,
    fields,
    change,
    switchTo,
    submit: () => submit.mutate(),
    isSending: submit.isPending,
    error: submit.error?.message ?? '',
  };
}
