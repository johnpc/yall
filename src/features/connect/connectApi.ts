import { isJsonObject, readString, type Json } from '../../../shared/json';
import { siteOrigin } from '../../lib/inviteLink';
import { hostToken } from '../auth/authApi';

/** Calls the server as the signed-in host. */
async function ask(method: string, path: string, body?: object): Promise<Json> {
  const response = await fetch(`${siteOrigin()}/oauth/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await hostToken()}`,
      ...(body && { 'content-type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error('That didn’t work. Try again in a minute.');
  return response.json();
}

/** Answers an app's request to connect; resolves to where the app wants the host sent back. */
export async function decide(request: string, allow: boolean): Promise<string> {
  const answer = await ask('POST', 'decide', { request, allow });
  return isJsonObject(answer) ? readString(answer, 'redirect') : '';
}

export async function fetchConnected(): Promise<boolean> {
  const answer = await ask('GET', 'connections');
  return isJsonObject(answer) && answer.connected === true;
}

/** Every connected app loses access at once. */
export const disconnectAll = async (): Promise<void> => void (await ask('DELETE', 'connections'));
