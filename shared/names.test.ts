import { describe, expect, it } from 'vitest';
import { resolve, words } from './names';

/** Part of a real guest list, as it came from the host's address book. */
const list = [
  'Shai Madjar',
  'Gracie Pulford',
  'Alex Gross',
  'Jake Rees',
  'Cody Peters',
  'Cody Peters',
  'Kimberly Kang',
  'Zach Johnson',
  'Jerry Johnson',
  'Haley Holler',
  'John Holler',
].map((name, i) => ({ id: String(i), name }));
const meant = (typed: string) => resolve(typed, list).map(({ name }) => name);

describe('who a typed name means', () => {
  it('ignores case, spacing, accents, emoji and punctuation', () => {
    expect(words('  Shai 🥄 ')).toEqual(['shai']);
    expect(words('Zoë  O’Neil!')).toEqual(['zoe', 'o', 'neil']);
  });

  it('knows a plus-one by first name', () => {
    expect(meant('Shai 🥄')).toEqual(['Shai Madjar']);
    expect(meant('gracie')).toEqual(['Gracie Pulford']);
    expect(meant('Alex')).toEqual(['Alex Gross']);
  });

  it('forgives a short form or a one-letter spelling, when the last name agrees', () => {
    expect(meant('Kim Kang')).toEqual(['Kimberly Kang']);
    expect(meant('Kody Peters')).toEqual(['Cody Peters', 'Cody Peters']);
    expect(meant('Kody Smith')).toEqual([]);
  });

  it('prefers the exact name to a near one', () => {
    expect(meant('John Holler')).toEqual(['John Holler']);
  });

  it('answers nobody rather than guess between two people', () => {
    const twoJohns = [...list, { id: 'x', name: 'John Smith' }];
    expect(resolve('John', twoJohns)).toEqual([]);
    expect(meant('Keri')).toEqual([]);
    expect(meant('🥄')).toEqual([]);
  });
});
