import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

vi.mock('@ionic/react', async (importOriginal) => {
  const { FieldStandIn } = await import('./testing/ionicFields');
  return {
    ...(await importOriginal<typeof import('@ionic/react')>()),
    IonInput: FieldStandIn,
    IonTextarea: FieldStandIn,
  };
});

const inBrowser = typeof window !== 'undefined';

// jsdom has no matchMedia; server tests run in Node and have no window at all.
if (inBrowser)
  window.matchMedia ??= (query: string) =>
    Object.assign(new EventTarget(), {
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    });

afterEach(() => {
  vi.restoreAllMocks();
  if (!inBrowser) return;
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
