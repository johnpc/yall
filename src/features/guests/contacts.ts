import { Capacitor, registerPlugin } from '@capacitor/core';

export interface Picked {
  name: string;
  phone: string;
}

interface ContactPickerPlugin {
  /** The system picker, several contacts at a time; empty when the host backs out. */
  pick(): Promise<{ contacts: Picked[] }>;
}
/** `ios/App/App/ContactPickerPlugin.swift` */
const Native = registerPlugin<ContactPickerPlugin>('ContactPicker');

interface WebPicker {
  select(properties: string[], options: { multiple: boolean }): Promise<WebContact[]>;
}
interface WebContact {
  name?: string[];
  tel?: string[];
}
const webPicker = (): WebPicker | null =>
  (navigator as Navigator & { contacts?: WebPicker }).contacts ?? null;

async function fromWeb(): Promise<Picked[]> {
  const chosen = await webPicker()
    ?.select(['name', 'tel'], { multiple: true })
    .catch(() => []);
  return (chosen ?? []).flatMap(({ name: [name] = [], tel: [phone] = [] }) =>
    name && phone ? [{ name, phone }] : [],
  );
}

/**
 * Names and numbers from the address book: the system picker in the iOS app (no permission asked;
 * the app sees only what the host taps), the Contact Picker API in Chrome on Android. Empty when
 * the host backs out.
 */
export async function pickContacts(): Promise<Picked[]> {
  if (Capacitor.isNativePlatform())
    return (await Native.pick().catch(() => ({ contacts: [] }))).contacts;
  return fromWeb();
}

/** Whether "From contacts" has anything behind it here. */
export const hasContacts = (): boolean => Capacitor.isNativePlatform() || webPicker() !== null;
