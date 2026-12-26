import { describe, expect, it } from 'vitest';
import { isWebAddress, linkLabel, splitLinks } from './links';

describe('links in text', () => {
  it('finds addresses and leaves the sentence around them', () => {
    expect(
      splitLinks('Join at https://meet.jpc.io/party. Bring snacks (see http://a.b/c).'),
    ).toEqual([
      { text: 'Join at ' },
      { url: 'https://meet.jpc.io/party' },
      { text: '. Bring snacks (see ' },
      { url: 'http://a.b/c' },
      { text: ').' },
    ]);
  });

  it('is just text when there are none', () => {
    expect(splitLinks('Bring a chair.')).toEqual([{ text: 'Bring a chair.' }]);
    expect(splitLinks('')).toEqual([]);
  });

  it('reads a link the way people say it', () => {
    expect(linkLabel('https://meet.jpc.io/party/')).toBe('meet.jpc.io/party');
  });
});

describe('isWebAddress', () => {
  it('takes http and https addresses and nothing else', () => {
    expect(isWebAddress('https://photos.example/nye')).toBe(true);
    expect(isWebAddress('http://x.test')).toBe(true);
    expect(isWebAddress('javascript:alert(1)')).toBe(false);
    expect(isWebAddress('photos.example/nye')).toBe(false);
    expect(isWebAddress('https://a b')).toBe(false);
    expect(isWebAddress('')).toBe(false);
  });
});
