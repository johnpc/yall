import { toastController } from '@ionic/core/components';

/** A short message at the top of the screen, clear of the thumb-side buttons. */
export function showToast(message: string): void {
  void toastController
    .create({ message, duration: 3500, position: 'top' })
    .then((toast) => toast.present());
}
