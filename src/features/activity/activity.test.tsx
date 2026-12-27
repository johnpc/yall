import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, tap } from '../../testing/renderApp';
import { sampleEvent } from '../../testing/sampleEvent';
import * as authApi from '../auth/authApi';
import * as eventsApi from '../events/eventsApi';
import * as guestsApi from '../guests/guestsApi';
import { forgetDevice } from './pushApi';

const { platform, plugin, heard, rememberDevice } = vi.hoisted(() => {
  const heard = new Map<string, (detail: { value: string }) => void>();
  return {
    heard,
    platform: vi.fn(() => 'ios'),
    rememberDevice: vi.fn(async (_input: { token: string; keep: boolean }) => ({ data: true })),
    plugin: {
      checkPermissions: vi.fn(async () => ({ receive: 'prompt' })),
      requestPermissions: vi.fn(async () => ({ receive: 'granted' })),
      register: vi.fn(async () => undefined),
      addListener: vi.fn(async (name: string, listener: (detail: { value: string }) => void) => {
        heard.set(name, listener);
        return { remove: vi.fn() };
      }),
    },
  };
});
vi.mock('@capacitor/push-notifications', () => ({ PushNotifications: plugin }));
vi.mock('@capacitor/core', async (actual) => ({
  ...(await actual<typeof import('@capacitor/core')>()),
  Capacitor: { getPlatform: platform, isNativePlatform: () => false },
}));
vi.mock('../../lib/backend', () => ({ backend: { mutations: { rememberDevice } } }));

beforeEach(() => {
  for (const mock of [rememberDevice, plugin.register]) mock.mockClear();
  platform.mockReturnValue('ios');
  plugin.checkPermissions.mockResolvedValue({ receive: 'prompt' });
  vi.spyOn(authApi, 'fetchHost').mockResolvedValue({ owner: 'h', name: 'June', email: 'j@x.io' });
  vi.spyOn(eventsApi, 'fetchEvents').mockResolvedValue([sampleEvent()]);
  vi.spyOn(guestsApi, 'fetchGuests').mockResolvedValue([]);
});

describe('notifications', () => {
  it('asks once the host says so, then keeps the phone’s address', async () => {
    renderApp('/');
    await tap('Notify me');
    await waitFor(() => expect(plugin.register).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText('Notify me')).toBeNull());
    heard.get('registration')?.({ value: 'phone' });
    expect(rememberDevice).toHaveBeenCalledWith({ token: 'phone', keep: true });
    await forgetDevice();
    expect(rememberDevice).toHaveBeenLastCalledWith({ token: 'phone', keep: false });
  });

  it('registers again on launch without asking, and opens the feed on a tap', async () => {
    plugin.checkPermissions.mockResolvedValue({ receive: 'granted' });
    renderApp('/');
    await waitFor(() => expect(plugin.register).toHaveBeenCalled());
    act(() => heard.get('pushNotificationActionPerformed')?.({ value: '' }));
    expect(await screen.findByText('Ana Ruiz is going, party of 2')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/activity');
  });

  it('says how to turn them back on', async () => {
    plugin.checkPermissions.mockResolvedValue({ receive: 'denied' });
    renderApp('/activity');
    expect(await screen.findByText(/Notifications are off/)).toBeInTheDocument();
    expect(plugin.register).not.toHaveBeenCalled();
  });

  it('offers nothing in a browser', async () => {
    platform.mockReturnValue('web');
    vi.mocked(eventsApi.fetchEvents).mockResolvedValue([sampleEvent({ rsvps: [] })]);
    renderApp('/activity');
    expect(await screen.findByText('No replies yet')).toBeInTheDocument();
    expect(screen.queryByText('Notify me')).toBeNull();
    await forgetDevice();
    expect(rememberDevice).not.toHaveBeenCalled();
  });
});
