import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../App';

/** Mounts the whole app at `path` with an empty cache. */
export function renderApp(path = '/') {
  window.history.replaceState(null, '', path);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
  return client;
}

export function typeInto(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

export function submitForm(): void {
  const form = document.querySelector('form');
  if (!form) throw new Error('No form on screen');
  fireEvent.submit(form);
}

export const tap = async (label: string): Promise<void> => {
  fireEvent.click(await screen.findByText(label));
};
