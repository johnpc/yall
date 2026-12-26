import { useIonActionSheet } from '@ionic/react';

interface Choice {
  header: string;
  /** What picking an option agrees to. */
  notice: string;
  options: readonly (readonly [id: string, label: string])[];
  onPick: (id: string) => void;
}

/** Asks for one of a few options in a sheet at the bottom of the screen. */
export function useChoice() {
  const [present] = useIonActionSheet();
  return ({ header, notice, options, onPick }: Choice) =>
    void present({
      header,
      subHeader: notice,
      buttons: [
        ...options.map(([id, text]) => ({ text, handler: () => onPick(id) })),
        { text: 'Never mind', role: 'cancel' },
      ],
    });
}
