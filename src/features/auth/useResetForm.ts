import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { showToast } from '../../lib/toast';
import { resetPassword } from './authApi';

export function useResetForm() {
  const token = useSearchParams()[0].get('token') ?? '';
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const save = useMutation({
    mutationFn: () => resetPassword(token, password),
    onSuccess: () => {
      showToast('Password saved. Sign in with it now.');
      navigate('/', { replace: true });
    },
    meta: { inline: true },
  });
  return {
    password,
    setPassword,
    submit: () => save.mutate(),
    isSending: save.isPending,
    error: save.error?.message ?? '',
    hasToken: token !== '',
  };
}
