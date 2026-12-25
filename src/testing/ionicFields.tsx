interface StandInProps {
  label: string;
  value: string;
  onIonInput: (event: { detail: { value: string } }) => void;
}

/** Ionic's text inputs don't hydrate in jsdom; this keeps their label, value and event. */
export function FieldStandIn({ label, value, onIonInput }: StandInProps) {
  return (
    <label>
      {label}
      <input
        value={value}
        onChange={(event) => onIonInput({ detail: { value: event.target.value } })}
      />
    </label>
  );
}
