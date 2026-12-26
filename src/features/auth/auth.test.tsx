import * as cognito from 'aws-amplify/auth';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, submitForm, tap, typeInto } from '../../testing/renderApp';
import * as connectApi from '../connect/connectApi';
import * as eventsApi from '../events/eventsApi';
import { sampleEvent } from '../../testing/sampleEvent';

const unlinkApple = vi.hoisted(() => vi.fn());
vi.mock('../../lib/backend', () => ({ backend: { mutations: { unlinkApple } } }));
vi.mock('aws-amplify/auth');
vi.mock('../../lib/useConfirm', () => ({
  useConfirm: () => (question: { onConfirm: () => void }) => question.onConfirm(),
}));
const auth = vi.mocked(cognito, { partial: true, deep: true });

const payload = { sub: 'sub', 'cognito:username': 'sub', name: 'June', email: 'june@example.com' };
const beSignedIn = () =>
  auth.fetchAuthSession.mockResolvedValue({
    tokens: { accessToken: { payload }, idToken: { payload } },
  });
const refusal = (name: string) => Object.assign(new Error('raw AWS text'), { name });

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  auth.fetchAuthSession.mockResolvedValue({});
  auth.signIn.mockResolvedValue({ isSignedIn: true, nextStep: { signInStep: 'DONE' } });
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([]);
  vi.spyOn(connectApi, 'fetchConnected').mockResolvedValue(false);
});

describe('signing up', () => {
  it('confirms the emailed code and lands on the events', async () => {
    renderApp();
    await screen.findByText('Invites worth opening');
    typeInto('Your name', 'June');
    typeInto('Email', ' june@example.com ');
    typeInto('Password', 'Long-enough-1');
    submitForm();
    expect(await screen.findByText('Check your email')).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({ username: 'june@example.com', password: 'Long-enough-1' }),
    );
    typeInto('Code', '123456 ');
    beSignedIn();
    submitForm();
    expect(await screen.findByText('Who’s coming over?')).toBeInTheDocument();
    expect(auth.confirmSignUp).toHaveBeenCalledWith({
      username: 'june@example.com',
      confirmationCode: '123456',
    });
  });
});

describe('signing in', () => {
  it.each([
    ['NotAuthorizedException', 'That email and password don’t match.'],
    ['UserNotFoundException', 'That email and password don’t match.'],
    ['NetworkError', 'Can’t reach yall. Check your connection.'],
    ['SomethingNew', 'That didn’t work. Try again in a minute.'],
  ])('explains %s', async (name, message) => {
    auth.signIn.mockRejectedValue(refusal(name));
    renderApp();
    await tap('I have an account');
    submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('sends a fresh code to someone who never confirmed', async () => {
    auth.signIn.mockResolvedValue({
      isSignedIn: false,
      nextStep: { signInStep: 'CONFIRM_SIGN_UP' },
    });
    renderApp();
    await tap('I have an account');
    typeInto('Email', 'june@example.com');
    submitForm();
    expect(await screen.findByText('Check your email')).toBeInTheDocument();
    expect(auth.resendSignUpCode).toHaveBeenCalledWith({ username: 'june@example.com' });
  });
});

it('resets a forgotten password and signs in', async () => {
  renderApp();
  await tap('I have an account');
  await tap('Forgot password?');
  typeInto('Email', 'june@example.com');
  submitForm();
  expect(await screen.findByText('Choose a new password')).toBeInTheDocument();
  typeInto('Code', '654321');
  typeInto('New password', 'Even-longer-2');
  beSignedIn();
  submitForm();
  expect(await screen.findByText('Who’s coming over?')).toBeInTheDocument();
  expect(auth.confirmResetPassword).toHaveBeenCalledWith({
    username: 'june@example.com',
    confirmationCode: '654321',
    newPassword: 'Even-longer-2',
  });
});

it('opens on sign-in for a host who has signed in here before', async () => {
  localStorage.setItem('yall:returning', '1');
  renderApp();
  expect(await screen.findByText('Welcome back')).toBeInTheDocument();
});

it('remembers the device once someone signs in', async () => {
  renderApp();
  await tap('I have an account');
  typeInto('Email', 'june@example.com');
  typeInto('Password', 'Long-enough-1');
  beSignedIn();
  submitForm();
  expect(await screen.findByText('Who’s coming over?')).toBeInTheDocument();
  expect(localStorage.getItem('yall:returning')).toBe('1');
});

it('deletes the account from settings: connected apps, every event, the Apple link, then the sign-in', async () => {
  beSignedIn();
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([sampleEvent()]);
  const remove = vi.spyOn(eventsApi, 'deleteEvent').mockResolvedValue();
  // Apple being down must not keep someone's account alive.
  unlinkApple.mockResolvedValue({ data: null, errors: [{ message: 'down' }] });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const disconnect = vi.spyOn(connectApi, 'disconnectAll').mockResolvedValue();
  renderApp('/settings');
  fireEvent.click(await screen.findByText('Delete account', { selector: 'ion-button' }));
  await waitFor(() => expect(auth.deleteUser).toHaveBeenCalled());
  expect(remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'event-1' }));
  const order = [disconnect, remove, unlinkApple, auth.deleteUser].map(
    (call) => call.mock.invocationCallOrder[0] ?? 0,
  );
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

it('signs out from settings', async () => {
  beSignedIn();
  renderApp('/settings');
  expect(await screen.findByText('june@example.com')).toBeInTheDocument();
  await tap('Sign out');
  await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
});
