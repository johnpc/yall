import { IonButton } from '@ionic/react';
import { useState } from 'react';
import { Field } from '../../components/Field';
import { useAddGuest } from './useGuests';
import { hasContacts, pickContacts } from './contacts';

/** Name and number, by hand or from the address book (the iOS app's picker, or Chrome's on Android). */
export function AddGuest({ eventId }: { eventId: string }) {
  const add = useAddGuest();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const submit = () => {
    if (!name.trim() || !phone.trim()) return;
    add.mutate({ eventId, name, phone }, { onSuccess: () => (setName(''), setPhone('')) });
  };
  const fromContacts = async () => {
    for (const contact of await pickContacts()) add.mutate({ eventId, ...contact });
  };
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
