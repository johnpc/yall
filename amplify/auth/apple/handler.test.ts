// @vitest-environment node
import {
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handler } from './handler';
import * as token from './token';

const EMAIL = 'june@example.com';
const pool = {
  version: '1',
  region: 'us-west-2',
  userPoolId: 'pool',
  userName: 'june',
  callerContext: { awsSdkVersion: '', clientId: '' },
};
const spyOnSend = () =>
  vi
    .spyOn(CognitoIdentityProviderClient.prototype, 'send')
    .mockImplementation(async () => undefined);
let send: ReturnType<typeof spyOnSend>;

beforeEach(() => {
  send = spyOnSend();
  vi.spyOn(token, 'emailFromApple').mockImplementation(async (value) =>
    value === 'good' ? EMAIL : null,
  );
});

async function signUp(email: string, clientMetadata?: Record<string, string>) {
  const response = { autoConfirmUser: false, autoVerifyEmail: false, autoVerifyPhone: false };
  await handler({
    ...pool,
    triggerSource: 'PreSignUp_SignUp',
    request: { userAttributes: { email }, clientMetadata },
    response,
  });
  return response;
}

async function answer(challengeAnswer: string, userAttributes: Record<string, string>) {
  const response = { answerCorrect: false };
  await handler({
    ...pool,
    triggerSource: 'VerifyAuthChallengeResponse_Authentication',
    request: { userAttributes, challengeAnswer, privateChallengeParameters: {} },
    response,
  });
  return response.answerCorrect;
}

describe('signing up', () => {
  it('skips the emailed code only for the address Apple vouches for', async () => {
    expect(await signUp('June@Example.com', { appleToken: 'good' })).toMatchObject({
      autoConfirmUser: true,
      autoVerifyEmail: true,
    });
    expect(await signUp('victim@example.com', { appleToken: 'good' })).toMatchObject({
      autoConfirmUser: false,
    });
    expect(await signUp(EMAIL)).toMatchObject({ autoConfirmUser: false });
  });
});

describe('answering with Apple’s token', () => {
  const confirmed = { email: EMAIL, email_verified: 'true', 'cognito:user_status': 'CONFIRMED' };

  it('opens the account with the same address', async () => {
    expect(await answer('good', confirmed)).toBe(true);
    expect(send).not.toHaveBeenCalled();
  });

  it('opens no other account', async () => {
    expect(await answer('bad', confirmed)).toBe(false);
    expect(await answer('good', { ...confirmed, email: 'victim@example.com' })).toBe(false);
  });

  it('ignores an address someone typed in but never proved', async () => {
    expect(await answer('good', { ...confirmed, email_verified: 'false' })).toBe(false);
  });

  it('takes over an unfinished sign-up, replacing whatever password it had', async () => {
    const already = Object.assign(new Error(), { name: 'NotAuthorizedException' });
    send.mockImplementationOnce(async () => undefined).mockRejectedValueOnce(already);
    expect(await answer('good', { email: EMAIL, 'cognito:user_status': 'UNCONFIRMED' })).toBe(true);
    expect(send.mock.calls[0]?.[0]).toBeInstanceOf(AdminSetUserPasswordCommand);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('leaves an unfinished sign-up alone without a good token', async () => {
    expect(await answer('bad', { email: EMAIL, 'cognito:user_status': 'UNCONFIRMED' })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
});

it('asks once, and never for a second try', async () => {
  const define = async (results: boolean[]) => {
    const session = results.map((challengeResult) => ({
      challengeName: 'CUSTOM_CHALLENGE' as const,
      challengeResult,
    }));
    const response = { challengeName: '', issueTokens: false, failAuthentication: false };
    await handler({
      ...pool,
      triggerSource: 'DefineAuthChallenge_Authentication',
      request: { userAttributes: {}, session },
      response,
    });
    return response;
  };
  expect(await define([])).toMatchObject({
    challengeName: 'CUSTOM_CHALLENGE',
    issueTokens: false,
    failAuthentication: false,
  });
  expect(await define([true])).toMatchObject({ issueTokens: true, failAuthentication: false });
  expect(await define([false])).toMatchObject({ issueTokens: false, failAuthentication: true });
});
