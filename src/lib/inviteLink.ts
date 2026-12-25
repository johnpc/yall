import { Capacitor } from '@capacitor/core';

const PUBLIC_ORIGIN = 'https://yall.jpc.io';

/** The site guests open. The native shell runs on its own origin, so it uses the public one. */
export const siteOrigin = (): string =>
  Capacitor.isNativePlatform() ? PUBLIC_ORIGIN : window.location.origin;

export const inviteLink = (slug: string): string => `${siteOrigin()}/e/${slug}`;
