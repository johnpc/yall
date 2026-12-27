import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { sampleEvent } from '../../testing/sampleEvent';
import * as toast from '../../lib/toast';
import { useShareInvite } from './useShareInvite';

const share = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/share', () => ({ Share: { share } }));

afterEach(() => vi.unstubAllGlobals());
const link = `${window.location.origin}/e/event-1`;

it('shares the bare link, so iMessage shows the full preview', async () => {
  vi.stubGlobal('navigator', { share: vi.fn() });
  share.mockRejectedValue(new Error('Share canceled'));
  renderHook(() => useShareInvite(sampleEvent())).result.current.share();
  await waitFor(() => expect(share).toHaveBeenCalledWith({ url: link }));
});

it('copies the link where sharing isn’t available', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  const shown = vi.spyOn(toast, 'showToast').mockImplementation(() => undefined);
  renderHook(() => useShareInvite(sampleEvent())).result.current.share();
  await waitFor(() => expect(shown).toHaveBeenCalledWith('Invite link copied'));
  expect(writeText).toHaveBeenCalledWith(link);
});
