import { IonButton, IonIcon } from '@ionic/react';
import { addOutline } from 'ionicons/icons';
import { useState } from 'react';
import { Field } from '../../components/Field';
import { useAddGuest } from './useGuests';
import { hasContacts, pickContacts } from './contacts';

interface Props {
  eventId: string;
  /** Start folded to one row of buttons; a list that already has people needs the room. */
  collapsed?: boolean;
}

/** Name and number, by hand or from the address book (the iOS app's picker, or Chrome's on Android). */
export function AddGuest({ eventId, collapsed = false }: Props) {
  const add = useAddGuest();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [typing, setTyping] = useState(!collapsed);
  const submit = () => {
    if (!name.trim() || !phone.trim()) return;
    add.mutate({ eventId, name, phone }, { onSuccess: () => (setName(''), setPhone('')) });
  };
  const fromContacts = async () => {
    for (const contact of await pickContacts()) add.mutate({ eventId, ...contact });
  };
  if (!typing)
    return (
      <div className="add-guest add-guest-folded">
        <IonButton size="small" fill="outline" onClick={() => setTyping(true)}>
          <IonIcon slot="start" icon={addOutline} />
          Add someone
        </IonButton>
        {hasContacts() && (
          <IonButton size="small" fill="outline" onClick={() => void fromContacts()}>
            From contacts
          </IonButton>
        )}
        {add.error && <p role="alert">{add.error.message}</p>}
      </div>
    );
  return (
    <form
      className="add-guest"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Field label="Name" value={name} onChange={setName} autocomplete="off" maxlength={60} />
      <Field
        label="Phone"
        type="tel"
        inputmode="tel"
        value={phone}
        onChange={setPhone}
        autocomplete="off"
        maxlength={30}
      />
      {add.error && <p role="alert">{add.error.message}</p>}
      <div>
        <IonButton type="submit" fill="outline" disabled={add.isPending}>
          Add to the list
        </IonButton>
        {hasContacts() && (
          <IonButton fill="clear" onClick={() => void fromContacts()}>
            From contacts
          </IonButton>
        )}
      </div>
    </form>
  );
}
