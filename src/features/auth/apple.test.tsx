import { Capacitor } from '@capacitor/core';
import * as cognito from 'aws-amplify/auth';
import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, tap } from '../../testing/renderApp';
import * as eventsApi from '../events/eventsApi';

const authorize = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/core', async (original) => ({
  ...(await original<typeof import('@capacitor/core')>()),
  registerPlugin: () => ({ authorize }),
}));
const linkApple = vi.hoisted(() => vi.fn());
vi.mock('../../lib/backend', () => ({ backend: { mutations: { linkApple } } }));
vi.mock('aws-amplify/auth');
// Notifications have tests of their own; jsdom has no such plugin.
vi.mock('../activity/pushApi', () => ({
  readPermission: async () => 'none',
  startPush: () => () => undefined,
  forgetDevice: async () => undefined,
}));
vi.hoisted(() => vi.stubEnv('VITE_APPLE_SERVICES_ID', 'com.johncorser.yall.signin'));
const auth = vi.mocked(cognito, { partial: true, deep: true });

const EMAIL = 'june@example.com';
const TOKEN = `head.${btoa(JSON.stringify({ email: 'June@Example.com' }))}.sign`;
const payload = { sub: 'sub', 'cognito:username': 'sub', name: 'June', email: EMAIL };
const wantsNext = (signInStep: 'DONE' | 'CONFIRM_SIGN_UP') => ({
  isSignedIn: signInStep === 'DONE',
  nextStep: { signInStep },
});
const webSignIn = vi.fn();
const onPlatform = (platform: string) =>
  vi.spyOn(Capacitor, 'getPlatform').mockReturnValue(platform);

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([]);
  auth.fetchAuthSession.mockResolvedValue({});
  auth.confirmSignIn.mockImplementation(async () => {
    auth.fetchAuthSession.mockResolvedValue({
      tokens: { accessToken: { payload }, idToken: { payload } },
    });
    return wantsNext('DONE');
  });
  auth.signUp.mockResolvedValue({ isSignUpComplete: true, nextStep: { signUpStep: 'DONE' } });
  window.AppleID = { auth: { init: vi.fn(), signIn: webSignIn } };
});
afterEach(() => delete window.AppleID);

const landed = () => screen.findByText('Who’s coming over?');

describe('on iOS', () => {
  beforeEach(() => void onPlatform('ios'));

  it('asks with the system sheet and opens an account in Apple’s name for them', async () => {
    authorize.mockResolvedValue({ token: TOKEN, name: 'June Park', code: 'c0de' });
    linkApple.mockResolvedValue({ data: true });
    renderApp();
    await tap('Continue with Apple');
    expect(await landed()).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        username: EMAIL,
        options: {
          userAttributes: { email: EMAIL, name: 'June Park' },
          clientMetadata: { appleToken: TOKEN },
        },
      }),
    );
    expect(auth.confirmSignIn).toHaveBeenCalledWith({ challengeResponse: TOKEN });
    expect(webSignIn).not.toHaveBeenCalled();
    expect(linkApple).toHaveBeenCalledWith({ client: 'app', code: 'c0de' });
  });

  it('says nothing when they close the sheet', async () => {
    authorize.mockResolvedValue({ token: '', name: '' });
    renderApp();
    await tap('Continue with Apple');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continue with Apple' })).toBeEnabled(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });
});

describe('on the web', () => {
  it('asks with Apple’s popup, and knows a returning host', async () => {
    auth.signUp.mockRejectedValue(Object.assign(new Error(), { name: 'UsernameExistsException' }));
    webSignIn.mockResolvedValue({ authorization: { id_token: TOKEN, code: 'c0de' } });
    // Not being able to link is no reason to keep them out.
    linkApple.mockRejectedValue(new Error('down'));
    renderApp();
    await tap('Continue with Apple');
    expect(await landed()).toBeInTheDocument();
    expect(linkApple).toHaveBeenCalledWith({ client: 'web', code: 'c0de' });
  });

  it('tries again after claiming a sign-up nobody finished', async () => {
    webSignIn.mockResolvedValue({
      authorization: { id_token: TOKEN },
      user: { name: { firstName: 'June' } },
    });
    auth.confirmSignIn.mockResolvedValueOnce(wantsNext('CONFIRM_SIGN_UP'));
    renderApp();
    await tap('Continue with Apple');
    expect(await landed()).toBeInTheDocument();
    expect(auth.confirmSignIn).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['Apple fails', () => webSignIn.mockRejectedValue({ error: 'invalid_client' })],
    ['its script never loaded', () => delete window.AppleID],
    [
      'the token is unreadable',
      () => webSignIn.mockResolvedValue({ authorization: { id_token: 'nonsense' } }),
    ],
    [
      'the account can’t be made',
      () => {
        webSignIn.mockResolvedValue({ authorization: { id_token: TOKEN } });
        auth.signUp.mockRejectedValue(new Error('down'));
      },
    ],
  ])('offers email when %s', async (_label, breakIt) => {
    breakIt();
    renderApp();
    await tap('Continue with Apple');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Apple sign-in didn’t go through. Try again, or use your email.',
    );
  });

  it('forgives a closed popup', async () => {
    webSignIn.mockRejectedValue({ error: 'popup_closed_by_user' });
    renderApp();
    await tap('Continue with Apple');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Continue with Apple' })).toBeEnabled(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('loads Apple’s script before the tap', async () => {
    delete window.AppleID;
    renderApp();
    await screen.findByText('Continue with Apple');
    const script = document.querySelector<HTMLScriptElement>(
      'script[src*="appleid.cdn-apple.com"]',
    );
    const init = vi.fn();
    window.AppleID = { auth: { init, signIn: webSignIn } };
    script?.onload?.(new Event('load'));
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'com.johncorser.yall.signin', usePopup: true }),
    );
    script?.dispatchEvent(new Event('error'));
    expect(script?.isConnected).toBe(false);
  });
});

it('stays off Android, where neither works', async () => {
  onPlatform('android');
  renderApp();
  await screen.findByText('Invites worth opening');
  expect(screen.queryByText('Continue with Apple')).not.toBeInTheDocument();
});
