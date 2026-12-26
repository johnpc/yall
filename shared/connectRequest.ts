/** Where a connection may send a host back to: Claude's own callback, or an app on their computer. */
const CLAUDE_CALLBACKS = [
  'https://claude.ai/api/mcp/auth_callback',
  'https://claude.com/api/mcp/auth_callback',
];

function isLoopback(uri: string): boolean {
  if (!URL.canParse(uri)) return false;
  const { protocol, hostname } = new URL(uri);
  return protocol === 'http:' && ['localhost', '127.0.0.1'].includes(hostname);
}

export const isAllowedCallback = (uri: string): boolean =>
  CLAUDE_CALLBACKS.includes(uri) || isLoopback(uri);

const withoutPort = (uri: string): string => {
  const url = new URL(uri);
  url.port = '';
  return url.href;
};

/** Apps on a computer pick a new port each time, so theirs match on everything else. */
const sameCallback = (a: string, b: string): boolean =>
  a === b || (isLoopback(a) && isLoopback(b) && withoutPort(a) === withoutPort(b));

/**
 * A client's id is just its callbacks, encoded. Registration has nothing to store that way, and
 * nothing to trust either: anyone may register, so only the allowed callbacks above carry weight.
 */
export const clientIdFor = (callbacks: string[]): string =>
  btoa(JSON.stringify(callbacks)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

function callbacksOf(clientId: string): string[] {
  try {
    const decoded: string[] = JSON.parse(atob(clientId.replaceAll('-', '+').replaceAll('_', '/')));
    return Array.isArray(decoded) ? decoded.filter((uri) => typeof uri === 'string') : [];
  } catch {
    return [];
  }
}

export interface ConnectRequest {
  clientId: string;
  callback: string;
  challenge: string;
  state: string;
  /** Named from where the answer goes, never from what the client calls itself. */
  appName: string;
}

/** The authorization request in the address of `/connect`; null when any part of it is off. */
export function readConnectRequest(params: URLSearchParams): ConnectRequest | null {
  const get = (name: string) => params.get(name) ?? '';
  const [clientId, callback, challenge] = [
    get('client_id'),
    get('redirect_uri'),
    get('code_challenge'),
  ];
  const isKnown =
    isAllowedCallback(callback) &&
    callbacksOf(clientId).some((uri) => isAllowedCallback(uri) && sameCallback(uri, callback));
  const isProven = get('code_challenge_method') === 'S256' && /^[\w-]{43}$/.test(challenge);
  if (get('response_type') !== 'code' || !isKnown || !isProven) return null;
  return {
    clientId,
    callback,
    challenge,
    state: get('state'),
    appName: isLoopback(callback) ? 'an app on this computer' : 'Claude',
  };
}
