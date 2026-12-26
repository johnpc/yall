import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { readConnectRequest } from '../../../shared/connectRequest';
import { useSession } from '../auth/useSession';
import { decide } from './connectApi';

/** The request an app sent the host here with, and the way to answer it. */
export function useConnect() {
  const { search } = useLocation();
  const { host } = useSession();
  const answer = useMutation({
    mutationFn: (allow: boolean) => decide(search, allow),
    onSuccess: (redirect) => window.location.assign(redirect),
    meta: { inline: true },
  });
  return {
    appName: readConnectRequest(new URLSearchParams(search))?.appName ?? null,
    email: host?.email ?? '',
    answer: answer.mutate,
    // Stays busy after a yes: the browser is on its way back to the app.
    isBusy: answer.isPending || answer.isSuccess,
    problem: answer.error?.message ?? '',
  };
}
