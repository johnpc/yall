import * as cognito from 'aws-amplify/auth';
import { backend } from '../../lib/backend';

export interface Host {
  /** How AppSync records ownership: `<sub>::<username>`. */
  owner: string;
  name: string;
  email: string;
}

const MESSAGES: Record<string, string> = {
  NotAuthorizedException: 'That email and password don’t match.',
  UserNotFoundException: 'That email and password don’t match.',
  UsernameExistsException: 'You already have an account. Sign in instead.',
  InvalidPasswordException:
    'Use at least 8 characters, with upper and lower case, a number and a symbol.',
  CodeMismatchException: 'That code isn’t right. Check the latest email.',
  ExpiredCodeException: 'That code has expired. Start again to get a new one.',
  LimitExceededException: 'Too many tries. Wait a few minutes.',
  NetworkError: 'Can’t reach yall. Check your connection.',
};

/** Runs a Cognito call, turning a refusal into a sentence for the person signing in. */
async function friendly<Result>(call: Promise<Result>): Promise<Result> {
  try {
    return await call;
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    throw new Error(MESSAGES[name] ?? 'That didn’t work. Try again in a minute.', { cause: error });
  }
}

export async function fetchHost(): Promise<Host | null> {
  const { tokens } = await friendly(cognito.fetchAuthSession());
  const claims = tokens?.idToken?.payload;
  if (!claims) return null;
  return {
    owner: `${claims.sub}::${claims['cognito:username']}`,
    name: String(claims.name ?? ''),
    email: String(claims.email ?? ''),
  };
}

/** The token that tells our own server who this host is. */
export async function hostToken(): Promise<string> {
  const { tokens } = await friendly(cognito.fetchAuthSession());
  return tokens?.idToken?.toString() ?? '';
}

/** Resolves to false when the account still needs its emailed code; a new one is on its way. */
export async function signIn(email: string, password: string): Promise<boolean> {
  const { nextStep } = await friendly(cognito.signIn({ username: email, password }));
  if (nextStep.signInStep !== 'CONFIRM_SIGN_UP') return true;
  await friendly(cognito.resendSignUpCode({ username: email }));
  return false;
}

export async function signUp(name: string, email: string, password: string): Promise<void> {
  await friendly(
    cognito.signUp({ username: email, password, options: { userAttributes: { email, name } } }),
  );
}

export async function confirmSignUp(email: string, code: string): Promise<void> {
  await friendly(cognito.confirmSignUp({ username: email, confirmationCode: code }));
}

export async function requestReset(email: string): Promise<void> {
  await friendly(cognito.resetPassword({ username: email }));
}

export async function confirmReset(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  await friendly(
    cognito.confirmResetPassword({ username: email, confirmationCode: code, newPassword }),
  );
}

export async function signOut(): Promise<void> {
  await friendly(cognito.signOut());
}

/**
 * The server erases everything at once: events, replies, guest lists, banners, connected apps,
 * the Apple link, and the sign-in itself. This device then forgets the dead tokens.
 */
export async function deleteAccount(): Promise<void> {
  const { errors } = await backend.mutations.deleteAccount();
  if (errors?.length) throw new Error('That didn’t work. Try again in a minute.');
  await cognito.signOut().catch(() => undefined);
}
