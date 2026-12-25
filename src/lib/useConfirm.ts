import { useIonAlert } from '@ionic/react';

interface Question {
  header: string;
  message: string;
  confirm: string;
  onConfirm: () => void;
}

/** Asks before something that can't be undone. */
export function useConfirm() {
  const [present] = useIonAlert();
  return ({ header, message, confirm, onConfirm }: Question) =>
    void present({
      header,
      message,
      buttons: [
        { text: 'Keep it', role: 'cancel' },
        { text: confirm, role: 'destructive', handler: onConfirm },
      ],
    });
}
