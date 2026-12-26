import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MUSE_RESTING } from '../../../shared/muse';
import { makeBanner, writeDetails } from './museApi';

const mutations = vi.hoisted(() => ({ writeDetails: vi.fn(), makeBanner: vi.fn() }));
vi.mock('../../lib/backend', () => ({ backend: { mutations } }));

const brief = { title: 'NYE', vibe: 'hype', when: 'Thu 8 PM', place: '', callLink: '', hints: '' };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('the muse’s answers', () => {
  it('hands back what was made', async () => {
    mutations.writeDetails.mockResolvedValue({ data: { description: 'Loud.' } });
    mutations.makeBanner.mockResolvedValue({ data: { key: 'banners/a.png' } });
    expect(await writeDetails(brief)).toBe('Loud.');
    expect(await makeBanner('NYE', 'hype', 'confetti')).toBe('banners/a.png');
    expect(mutations.makeBanner).toHaveBeenCalledWith({
      title: 'NYE',
      vibe: 'hype',
      theme: 'confetti',
    });
  });

  it('turns the model’s trouble into one plain sentence, kept out of the host’s way', async () => {
    mutations.writeDetails.mockResolvedValue({
      data: null,
      errors: [{ message: 'ThrottlingException' }],
    });
    mutations.makeBanner.mockResolvedValue({ data: null });
    await expect(writeDetails(brief)).rejects.toThrow('The muse couldn’t write that. Try again.');
    await expect(makeBanner('NYE', 'hype', 'confetti')).rejects.toThrow(
      'The muse couldn’t draw that.',
    );
  });

  it('says so word for word when the day’s share is used up', async () => {
    mutations.writeDetails.mockResolvedValue({ data: null, errors: [{ message: MUSE_RESTING }] });
    await expect(writeDetails(brief)).rejects.toThrow(MUSE_RESTING);
  });
});
