import { expect, it } from 'vitest';
import { replyNews } from './replyNews';

it('says who answered what, and how many they speak for', () => {
  const ana = { name: 'Ana Ruiz', partySize: 3 };
  expect(replyNews({ ...ana, status: 'going' }, false)).toBe('Ana Ruiz is going, party of 3');
  expect(replyNews({ ...ana, status: 'maybe', partySize: 1 }, false)).toBe('Ana Ruiz might come');
  expect(replyNews({ ...ana, status: 'no' }, false)).toBe('Ana Ruiz can’t make it');
  expect(replyNews({ ...ana, status: 'going' }, true)).toBe(
    'Ana Ruiz updated their reply: going, party of 3',
  );
});
