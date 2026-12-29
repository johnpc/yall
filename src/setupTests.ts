import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { matchMediaStandIn, screen } from './testing/screen';

vi.mock('@ionic/react', async (importOriginal) => {
  const { FieldStandIn } = await import('./testing/ionicFields');
  return {
    ...(await importOriginal<typeof import('@ionic/react')>()),
    IonInput: FieldStandIn,
    IonTextarea: FieldStandIn,
  };
});

const inBrowser = typeof window !== 'undefined';

// jsdom's matchMedia answers for a 1024px screen; tests run on a phone unless they ask for a wide
// one (`wideScreen`). Server tests run in Node and have no window at all.
if (inBrowser) window.matchMedia = matchMediaStandIn;

afterEach(() => {
  vi.restoreAllMocks();
  if (!inBrowser) return;
  screen.wide = false;
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
