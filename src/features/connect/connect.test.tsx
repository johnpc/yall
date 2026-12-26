import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clientIdFor } from '../../../shared/connectRequest';
import { renderApp, tap } from '../../testing/renderApp';
import * as authApi from '../auth/authApi';
import * as eventsApi from '../events/eventsApi';

vi.mock('../../lib/backend', () => ({ backend: {} }));
vi.mock('../../lib/useConfirm', () => ({
  useConfirm:
    () =>
    ({ onConfirm }: { onConfirm: () => void }) =>
      onConfirm(),
}));

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
const link = (callback = CALLBACK) =>
  `/connect?${new URLSearchParams({ response_type: 'code', client_id: clientIdFor([callback]), redirect_uri: callback, code_challenge: 'c'.repeat(43), code_challenge_method: 'S256', state: 's' })}`;
const fetch = vi.fn<typeof globalThis.fetch>();
const answer = (body: object, status = 200) =>
  fetch.mockImplementation(async () => new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  fetch.mockReset();
  vi.stubGlobal('fetch', fetch);
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({
    owner: 'o',
    name: 'June',
    email: 'june@example.com',
  });
  vi.spyOn(authApi, 'hostToken').mockResolvedValue('id-token');
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([]);
});
afterEach(() => vi.unstubAllGlobals());

describe('the consent page', () => {
  it('says who is asking and for which account, and sends the answer as the host', async () => {
    answer({ redirect: '#back' });
    renderApp(link());
    expect(await screen.findByText('Let Claude manage your events?')).toBeInTheDocument();
    expect(screen.getByText(/signed in as june@example.com/)).toBeInTheDocument();
    await tap('Allow');
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(String(url)).toMatch(/\/oauth\/decide$/);
    expect(init?.headers).toMatchObject({ authorization: 'Bearer id-token' });
    expect(JSON.parse(String(init?.body))).toMatchObject({ allow: true });
  });

  it('names an app by where it answers, not by what it says', async () => {
    renderApp(link('http://localhost:3118/callback'));
    expect(
      await screen.findByText('Let an app on this computer manage your events?'),
    ).toBeInTheDocument();
  });

  it('offers nothing to allow when the link is wrong', async () => {
    renderApp(link('https://evil.example/cb'));
    expect(await screen.findByText('This connection link isn’t right')).toBeInTheDocument();
    expect(screen.queryByText('Allow')).not.toBeInTheDocument();
  });

  it('says so when the answer doesn’t go through', async () => {
    answer({}, 500);
    renderApp(link());
    await tap('Don’t allow');
    expect(await screen.findByRole('alert')).toHaveTextContent('That didn’t work.');
  });
});

describe('settings', () => {
  it('disconnects Claude', async () => {
    answer({ connected: true });
    renderApp('/settings');
    expect(await screen.findByText(`${window.location.origin}/mcp`)).toBeInTheDocument();
    await tap('Disconnect Claude');
    await waitFor(() => expect(screen.queryByText('Disconnect Claude')).not.toBeInTheDocument());
    expect(fetch.mock.lastCall?.[1]?.method).toBe('DELETE');
  });

  it('offers no disconnect when nothing is connected', async () => {
    answer({ connected: false });
    renderApp('/settings');
    await screen.findByText('Connect Claude');
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(screen.queryByText('Disconnect Claude')).not.toBeInTheDocument();
  });
});
