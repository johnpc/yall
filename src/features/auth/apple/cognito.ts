import { confirmSignIn, signIn, signUp } from 'aws-amplify/auth';
import '../../../lib/backend';
import { emailInToken, type AppleAnswer } from './identity';

/** Cognito insists on a password. This one is random, never shown and never kept. */
const unusedPassword = (): string =>
  `Aa1!${Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;

/** Creates the account on a first visit. "Already exists" is the usual answer afterwards. */
async function ensureAccount(email: string, { token, name }: AppleAnswer): Promise<void> {
  const userAttributes = name ? { email, name: name.slice(0, 60) } : { email };
  const options = { userAttributes, clientMetadata: { appleToken: token } };
  await signUp({ username: email, password: unusedPassword(), options }).catch((error: Error) => {
    if (error.name !== 'UsernameExistsException') throw error;
  });
}

/** Resolves to the step Cognito wants next; DONE means signed in. */
async function answerWithToken(email: string, token: string): Promise<string> {
  await signIn({ username: email, options: { authFlowType: 'CUSTOM_WITHOUT_SRP' } });
  const { nextStep } = await confirmSignIn({ challengeResponse: token });
  return nextStep.signInStep;
}

/** Trades Apple's token for a Cognito session, in the account with the same email address. */
export async function openSession(answer: AppleAnswer): Promise<void> {
  const email = emailInToken(answer.token);
  await ensureAccount(email, answer);
  let step = await answerWithToken(email, answer.token);
  // An email sign-up nobody finished: the trigger has just confirmed it, so the second try works.
  if (step === 'CONFIRM_SIGN_UP') step = await answerWithToken(email, answer.token);
  if (step !== 'DONE') throw new Error(`Cognito wants ${step}`);
}
