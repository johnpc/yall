import displayFont from './fonts/bricolage-800.ttf?inline';
import bodyFont from './fonts/instrument-600.ttf?inline';

const fromDataUrl = (url: string): Buffer => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');

/** The two faces the preview is set in, inlined at build time. */
export const fonts = [
  { name: 'Display', data: fromDataUrl(displayFont), weight: 800 as const },
  { name: 'Body', data: fromDataUrl(bodyFont), weight: 600 as const },
];
