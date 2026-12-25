import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, submitForm, tap, typeInto } from '../../testing/renderApp';
import * as eventsApi from '../events/eventsApi';

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
  signIn: { email: vi.fn() },
  signUp: { email: vi.fn() },
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock('../../lib/backend', () => ({ backend: { auth } }));

const june = { id: 'host-1', name: 'June', email: 'june@example.com' };
const signedIn = { data: { session: { user: june } }, error: null };
const signedOut = { data: { session: null }, error: null };

beforeEach(() => {
  auth.getSession.mockResolvedValue(signedOut);
  for (const call of [
    auth.signOut,
    auth.signIn.email,
    auth.signUp.email,
    auth.requestPasswordReset,
    auth.resetPassword,
  ])
    call.mockReset().mockResolvedValue({ error: null });
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([]);
});

describe('signing in', () => {
  it('creates an account and lands on the events', async () => {
    renderApp();
    await screen.findByText('Invites worth opening');
    typeInto('Your name', 'June');
    typeInto('Email', ' june@example.com ');
    typeInto('Password', 'long enough');
    auth.getSession.mockResolvedValue(signedIn);
    submitForm();
    expect(await screen.findByText('Who’s coming over?')).toBeInTheDocument();
    expect(auth.signUp.email).toHaveBeenCalledWith({
      name: 'June',
      email: 'june@example.com',
      password: 'long enough',
    });
  });

  it.each([
    [{ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 }, 'That email and password don’t match.'],
    [{ status: 0 }, 'Can’t reach yall. Check your connection.'],
    [{ code: 'SOMETHING_NEW', status: 500 }, 'That didn’t work. Try again in a minute.'],
  ])('explains a refusal', async (error, message) => {
    auth.signIn.email.mockResolvedValue({ error });
    renderApp();
    await tap('I have an account');
    submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('emails a reset link', async () => {
    renderApp();
    await tap('I have an account');
    await tap('Forgot password?');
    typeInto('Email', 'june@example.com');
    submitForm();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If june@example.com has an account',
    );
    expect(auth.requestPasswordReset).toHaveBeenCalledWith({
      email: 'june@example.com',
      redirectTo: `${window.location.origin}/reset`,
    });
  });
});

describe('the reset link', () => {
  it('saves a new password', async () => {
    renderApp('/reset?token=t0k3n');
    await screen.findByText('Choose a new password');
    typeInto('New password', 'even longer');
    submitForm();
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(auth.resetPassword).toHaveBeenCalledWith({ token: 't0k3n', newPassword: 'even longer' });
  });

  it('spots a cut-off link', async () => {
    renderApp('/reset');
    expect(await screen.findByRole('alert')).toHaveTextContent('This reset link is incomplete');
  });
});

describe('settings', () => {
  it('signs out', async () => {
    auth.getSession.mockResolvedValue(signedIn);
    renderApp('/settings');
    expect(await screen.findByText('june@example.com')).toBeInTheDocument();
    await tap('Sign out');
    await waitFor(() => expect(auth.signOut).toHaveBeenCalled());
  });
});
