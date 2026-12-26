import { describe, expect, it } from 'vitest';
import { dialable, smsLink, texterFor } from './sms';

describe('texting from the host app', () => {
  it('knows which phones can open a text', () => {
    expect(texterFor('Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)')).toBe('ios');
    expect(texterFor('Mozilla/5.0 (Linux; Android 16; Pixel 9)')).toBe('android');
    expect(texterFor('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')).toBe('none');
  });

  it('spells the link the way each phone wants', () => {
    expect(smsLink(['(989) 555-0100', '+1 989 555 0101'], 'Hi there', 'ios')).toBe(
      'sms:/open?addresses=9895550100,+19895550101&body=Hi%20there',
    );
    expect(smsLink(['9895550100'], 'Hi', 'android')).toBe('sms:9895550100?body=Hi');
    expect(smsLink(['9895550100'], 'Hi', 'none')).toBe('');
    expect(smsLink(['  '], 'Hi', 'ios')).toBe('');
    expect(dialable('+1 (989) 555-0100')).toBe('+19895550100');
  });
});
