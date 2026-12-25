import { backend } from '../../lib/backend';
import { siteOrigin } from '../../lib/inviteLink';

export interface Host {
  id: string;
  name: string;
  email: string;
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'That email and password don’t match.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'You already have an account. Sign in instead.',
  PASSWORD_TOO_SHORT: 'Use at least 8 characters for your password.',
  INVALID_EMAIL: 'Check the email address.',
  INVALID_TOKEN: 'This reset link has expired. Request a new one.',
};

interface AuthFailure {
  code?: string;
  status?: number;
}

/** Turns an auth error into a sentence for the person signing in. */
export function check(error: AuthFailure | null): void {
  if (!error) return;
  if (error.status === 0) throw new Error('Can’t reach yall. Check your connection.');
  throw new Error(MESSAGES[error.code ?? ''] ?? 'That didn’t work. Try again in a minute.');
}

export async function fetchHost(): Promise<Host | null> {
  const { data, error } = await backend.auth.getSession();
  check(error);
  const user = data.session?.user;
  return user ? { id: user.id, name: user.name ?? '', email: user.email ?? '' } : null;
}

export async function signIn(email: string, password: string): Promise<void> {
  check((await backend.auth.signIn.email({ email, password })).error);
}

export async function signUp(name: string, email: string, password: string): Promise<void> {
  check((await backend.auth.signUp.email({ name, email, password })).error);
}

export async function signOut(): Promise<void> {
  check((await backend.auth.signOut()).error);
}

export async function requestReset(email: string): Promise<void> {
  check(
    (await backend.auth.requestPasswordReset({ email, redirectTo: `${siteOrigin()}/reset` })).error,
  );
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  check((await backend.auth.resetPassword({ token, newPassword })).error);
}
