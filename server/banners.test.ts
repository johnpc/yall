// @vitest-environment node
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { describe, expect, it, vi } from 'vitest';
import { bannerKey, bannerPath, contentTypeFor, s3Banners } from './banners';

describe('the banners bucket', () => {
  const bytes = new Uint8Array([1, 2, 3]);
  /** Answers S3 by key, the way the bucket would. */
  const bucket = (
    answers: Record<
      string,
      () => Promise<{
        Body?: { transformToByteArray(): Promise<Uint8Array> };
        ContentType?: string;
      }>
    >,
  ) => {
    vi.spyOn(S3Client.prototype, 'send').mockImplementation((command) => {
      const key = String((command as GetObjectCommand).input.Key);
      const answer = answers[key];
      return answer
        ? answer()
        : Promise.reject(Object.assign(new Error('gone'), { name: 'NoSuchKey' }));
    });
    return s3Banners('bucket', 'us-west-2');
  };

  it('hands back what the muse stored, typed as stored', async () => {
    const store = bucket({
      'banners/a.jpg': async () => ({
        Body: { transformToByteArray: async () => bytes },
        ContentType: 'image/jpeg',
      }),
    });
    expect(await store.read('banners/a.jpg')).toEqual({ body: bytes, contentType: 'image/jpeg' });
  });

  it('is a miss for a key the muse never wrote, and fails loudly otherwise', async () => {
    const store = bucket({
      'banners/empty.png': async () => ({}),
      'banners/denied.png': () => Promise.reject(new Error('denied')),
    });
    expect(await store.read('banners/b.png')).toBeNull();
    expect(await store.read('banners/empty.png')).toBeNull();
    await expect(store.read('banners/denied.png')).rejects.toThrow('denied');
  });
});

describe('banner names', () => {
  it('maps a stored key to its public path and back', () => {
    expect(bannerPath('banners/abc-123.png')).toBe('/b/abc-123.png');
    expect(bannerPath(undefined)).toBe('');
    expect(bannerPath('')).toBe('');
    expect(bannerKey('abc-123.png')).toBe('banners/abc-123.png');
    expect(bannerKey('abc.jpg')).toBe('banners/abc.jpg');
  });

  it('refuses names that aren’t one of ours', () => {
    expect(bannerKey('../secret')).toBeNull();
    expect(bannerKey('abc.gif')).toBeNull();
    expect(bannerKey('a b.png')).toBeNull();
  });

  it('knows a type from the name', () => {
    expect(contentTypeFor('x.png')).toBe('image/png');
    expect(contentTypeFor('x.jpg')).toBe('image/jpeg');
  });
});
