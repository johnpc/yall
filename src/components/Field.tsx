import { IonInput } from '@ionic/react';
import type { ComponentProps } from 'react';

type FieldProps = Omit<ComponentProps<typeof IonInput>, 'onChange' | 'value'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

/** A labelled text input. */
export function Field({ onChange, ...rest }: FieldProps) {
  return (
    <IonInput
      className="field"
      fill="solid"
      labelPlacement="stacked"
      onIonInput={(event) => onChange(event.detail.value ?? '')}
      {...rest}
    />
  );
}
