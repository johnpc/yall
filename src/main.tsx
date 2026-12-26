import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import './theme/variables.css';
import { setupIonicReact } from '@ionic/react';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startAppearance } from './features/settings/appearance';
import { persistOptions, queryClient, refreshRestored } from './lib/queryClient';

setupIonicReact({ mode: 'ios' });
startAppearance();

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={persistOptions}
        onSuccess={refreshRestored}
      >
        <App />
      </PersistQueryClientProvider>
    </StrictMode>,
  );
}
