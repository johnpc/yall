import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import type {
  CreateAuthChallengeTriggerEvent,
  DefineAuthChallengeTriggerEvent,
  PreSignUpTriggerEvent,
  VerifyAuthChallengeResponseTriggerEvent,
} from 'aws-lambda';
import { claimUnconfirmed } from './claim';
import { emailFromApple } from './token';

type TriggerEvent =
  | PreSignUpTriggerEvent
  | DefineAuthChallengeTriggerEvent
  | CreateAuthChallengeTriggerEvent
  | VerifyAuthChallengeResponseTriggerEvent;

const cognito = new CognitoIdentityProviderClient();
const audiences = (process.env.APPLE_AUDIENCES ?? '').split(',');

/** Whether Apple's token vouches for exactly this address. */
async function vouchesFor(token: string | undefined, email: string | undefined): Promise<boolean> {
  if (!token || !email) return false;
  return (await emailFromApple(token, audiences)) === email.toLowerCase();
}

/** A sign-up that arrives with Apple's token needs no emailed code. Others are untouched. */
async function preSignUp({ request, response }: PreSignUpTriggerEvent): Promise<void> {
  if (!(await vouchesFor(request.clientMetadata?.appleToken, request.userAttributes.email))) return;
  response.autoConfirmUser = true;
  response.autoVerifyEmail = true;
}

/** One question, one chance: show Apple's token for this account. */
function defineChallenge({ request, response }: DefineAuthChallengeTriggerEvent): void {
  const [answered] = request.session;
  response.issueTokens = answered?.challengeName === 'CUSTOM_CHALLENGE' && answered.challengeResult;
  response.failAuthentication = Boolean(answered) && !response.issueTokens;
  if (!answered) response.challengeName = 'CUSTOM_CHALLENGE';
}

async function verifyChallenge(event: VerifyAuthChallengeResponseTriggerEvent): Promise<void> {
  const { userAttributes, challengeAnswer } = event.request;
  const isUnconfirmed = userAttributes['cognito:user_status'] === 'UNCONFIRMED';
  // A confirmed host can type any address into their profile; only a verified one is theirs.
  const isTheirs = isUnconfirmed || userAttributes.email_verified === 'true';
  const isVouched = isTheirs && (await vouchesFor(challengeAnswer, userAttributes.email));
  if (isVouched && isUnconfirmed) {
    await claimUnconfirmed(cognito, { UserPoolId: event.userPoolId, Username: event.userName });
  }
  event.response.answerCorrect = isVouched;
}

export const handler = async (event: TriggerEvent): Promise<TriggerEvent> => {
  switch (event.triggerSource) {
    case 'PreSignUp_SignUp':
      await preSignUp(event);
      break;
    case 'DefineAuthChallenge_Authentication':
      defineChallenge(event);
      break;
    case 'CreateAuthChallenge_Authentication':
      event.response.publicChallengeParameters = { answer: 'apple-token' };
      event.response.privateChallengeParameters = {};
      break;
    case 'VerifyAuthChallengeResponse_Authentication':
      await verifyChallenge(event);
      break;
  }
  return event;
};
