import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { requestReset, signIn, signUp } from './authApi';
import { SESSION_KEY } from './useSession';

export type Mode = 'signUp' | 'signIn' | 'forgot';

export function useSignInForm() {
  const client = useQueryClient();
  const [mode, setMode] = useState<Mode>('signUp');
  const [fields, setFields] = useState({ name: '', email: '', password: '' });
  const [sentTo, setSentTo] = useState('');

  const submit = useMutation({
    mutationFn: async () => {
      const email = fields.email.trim();
      if (mode === 'forgot') return requestReset(email);
      return mode === 'signUp'
        ? signUp(fields.name.trim(), email, fields.password)
        : signIn(email, fields.password);
    },
    onSuccess: async () => {
      if (mode === 'forgot') setSentTo(fields.email.trim());
      else await client.invalidateQueries({ queryKey: SESSION_KEY });
    },
    // The form shows its own message beside the button.
    meta: { inline: true },
  });

  const change = (field: keyof typeof fields) => (value: string) =>
    setFields((current) => ({ ...current, [field]: value }));
  const switchTo = (next: Mode) => {
    submit.reset();
    setSentTo('');
    setMode(next);
  };

  return {
    mode,
    fields,
    change,
    switchTo,
    sentTo,
    submit: () => submit.mutate(),
    isSending: submit.isPending,
    error: submit.error?.message ?? '',
  };
}
