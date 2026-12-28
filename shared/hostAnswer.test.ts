import { expect, it } from 'vitest';
import { byHost, hostAnswerId } from './hostAnswer';

it('marks the host’s answers apart from guests’ own replies', () => {
  expect(byHost({ id: hostAnswerId('keysam000001') })).toBe(true);
  expect(byHost({ id: 'a3f9c2'.padEnd(64, '0') })).toBe(false);
});
