import { expect, it } from 'vitest';
import { readAppearance, saveAppearance, startAppearance } from './appearance';

it('follows the device until the host chooses', () => {
  startAppearance();
  expect(readAppearance()).toBe('system');
  expect(document.documentElement.dataset.theme).toBe('light');
  saveAppearance('dark');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(readAppearance()).toBe('dark');
});
