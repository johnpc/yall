import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';
import { canUseApple, prepareApple, signInWithApple } from './appleApi';
import { useFinishSignIn } from './useSession';

export function useAppleSignIn() {
  const finish = useFinishSignIn();
  useEffect(prepareApple, []);
  const attempt = useMutation({
    mutationFn: signInWithApple,
    onSuccess: async (isSignedIn) => {
      if (isSignedIn) await finish();
    },
    // Shown under the button.
    meta: { inline: true },
  });
  return {
    isAvailable: canUseApple(),
    start: () => attempt.mutate(),
    isBusy: attempt.isPending,
    error: attempt.error?.message ?? '',
  };
}
