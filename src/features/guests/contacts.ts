interface ContactPicker {
  select(properties: string[], options: { multiple: boolean }): Promise<Contact[]>;
}
interface Contact {
  name?: string[];
  tel?: string[];
}
type WithContacts = Navigator & { contacts?: ContactPicker };

const picker = (): ContactPicker | null => (navigator as WithContacts).contacts ?? null;

/** Names and numbers from the address book; empty when the browser has none or the host backed out. */
export async function pickContacts(): Promise<{ name: string; phone: string }[]> {
  const chosen = await picker()
    ?.select(['name', 'tel'], { multiple: true })
    .catch(() => []);
  return (chosen ?? []).flatMap((contact) => {
    const [name] = contact.name ?? [];
    const [phone] = contact.tel ?? [];
    return name && phone ? [{ name, phone }] : [];
  });
}
/** Chrome on Android offers the address book; nothing else does yet. */
export const hasContacts = (): boolean => picker() !== null;
