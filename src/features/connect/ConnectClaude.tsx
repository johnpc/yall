import { IonButton } from '@ionic/react';
import { useConnections } from './useConnections';
import './ConnectPage.css';

/** Settings: how to connect Claude, and how to take it back. */
export function ConnectClaude() {
  const { address, copy, isConnected, disconnect, isBusy } = useConnections();
  return (
    <section>
      <h2>Connect Claude</h2>
      <p>
        Ask Claude to make events and check who’s coming. In Claude’s settings, add a custom
        connector with this address:
      </p>
      <p className="connect-address">{address}</p>
      <IonButton fill="outline" onClick={copy}>
        Copy address
      </IonButton>
      {isConnected && (
        <IonButton fill="clear" color="danger" disabled={isBusy} onClick={disconnect}>
          Disconnect Claude
        </IonButton>
      )}
    </section>
  );
}
