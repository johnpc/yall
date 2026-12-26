import type { Host } from '../../src/features/auth/authApi';

const KEY = 'fake:host';
export const CODE = '123456';

const save = (host: Host) => localStorage.setItem(KEY, JSON.stringify(host));

export async function fetchHost(): Promise<Host | null> {
  return JSON.parse(localStorage.getItem(KEY) ?? 'null');
}

/** The fake server takes a host's word for who they are. */
export const hostToken = async () => btoa(encodeURIComponent(localStorage.getItem(KEY) ?? ''));

/** Keeps the name for after the code, as Cognito does. */
export async function signUp(name: string, email: string): Promise<void> {
  sessionStorage.setItem(email, name);
}

export async function confirmSignUp(_email: string, code: string): Promise<void> {
  if (code !== CODE) throw new Error('That code isn’t right. Check the latest email.');
}

export async function signIn(email: string): Promise<boolean> {
  save({ owner: email, email, name: sessionStorage.getItem(email) ?? '' });
  return true;
}

export const requestReset = async () => undefined;
export const confirmReset = async () => undefined;
export const signOut = async () => localStorage.removeItem(KEY);
/** The fake server erases the host's rows, as erase-account does; this device forgets them. */
export async function deleteAccount(): Promise<void> {
  const host = await fetchHost();
  if (host)
    await fetch('/fake', {
      method: 'POST',
      body: JSON.stringify({ op: 'eraseHost', owner: host.owner }),
    });
  localStorage.removeItem(KEY);
}
