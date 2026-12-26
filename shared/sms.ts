/** iPhones and Androids spell a text-with-recipients link differently; desktops can't open one. */
export type Texter = 'ios' | 'android' | 'none';

export function texterFor(userAgent: string): Texter {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  return /Android/.test(userAgent) ? 'android' : 'none';
}

/** Digits and a leading plus, as Messages wants them. */
export const dialable = (phone: string): string => phone.replace(/[^\d+]/g, '');

/** A link that opens Messages to `numbers` with `body` filled in, or empty where that can't work. */
export function smsLink(numbers: string[], body: string, texter: Texter): string {
  const to = numbers.map(dialable).filter(Boolean);
  if (texter === 'none' || !to.length) return '';
  const text = encodeURIComponent(body);
  return texter === 'ios'
    ? `sms:/open?addresses=${to.join(',')}&body=${text}`
    : `sms:${to.join(',')}?body=${text}`;
}
