import { IonButton, IonIcon } from '@ionic/react';
import { personAddOutline } from 'ionicons/icons';
import { hasContacts, pickContacts } from './contacts';
import { useAddGuest } from './useGuests';

/** Puts people from the address book on the guest list, each with their own link to text. */
export function InviteFromContacts({ eventId }: { eventId: string }) {
  const add = useAddGuest();
  if (!hasContacts()) return null;
  const pick = async () => {
    for (const contact of await pickContacts()) add.mutate({ eventId, ...contact });
  };
  return (
    <>
      <IonButton fill="clear" onClick={() => void pick()}>
        <IonIcon slot="start" icon={personAddOutline} />
        Invite from contacts
      </IonButton>
      {add.error && <p role="alert">{add.error.message}</p>}
    </>
  );
}
