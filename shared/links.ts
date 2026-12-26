/** A run of text, or a web address inside it. */
export type Segment = { text: string } | { url: string };

const URL_PATTERN = /https?:\/\/[^\s<>"'`]+/g;
/** Sentence punctuation that follows a link rather than belonging to it. */
const TRAILING = /[.,;:!?)\]]+$/;

/** Splits text around the web addresses in it, so each can become a link. */
export function splitLinks(text: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(TRAILING, '');
    if (match.index > last) segments.push({ text: text.slice(last, match.index) });
    segments.push({ url });
    last = match.index + url.length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** "meet.jpc.io/party" for https://meet.jpc.io/party: what a link reads as. */
export const linkLabel = (url: string): string =>
  url.replace(/^https?:\/\//, '').replace(/\/$/, '');

/** A link worth following: http or https, nothing else (a `javascript:` address is not a link). */
export const isWebAddress = (text: string): boolean => /^https?:\/\/\S+$/i.test(text);
