import type { Json } from '../../../shared/json';

/** What AppSync hands the function: the mutation's arguments, and sometimes which field it was. */
export interface ResolverEvent {
  info?: { fieldName?: string };
  arguments?: Json;
  /** The signed-in host, from their verified token. */
  identity?: { sub?: string };
}

export const text = (value: Json | undefined): string => (typeof value === 'string' ? value : '');

export const need = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

/** The mutation's arguments as an object, whatever AppSync sent. */
export const argsOf = ({ arguments: args }: ResolverEvent): Record<string, Json> =>
  args && typeof args === 'object' && !Array.isArray(args) ? args : {};

/** Which mutation this is: AppSync may say, and the arguments always tell (only a banner has a theme). */
export const fieldOf = (event: ResolverEvent): string =>
  event.info?.fieldName ?? ('theme' in argsOf(event) ? 'makeBanner' : 'writeDetails');
