import { IonApp, IonRouterOutlet } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { lazy, Suspense } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { LoadState } from './components/LoadState';
import { SignInPage } from './features/auth/SignInPage';
import { useSession } from './features/auth/useSession';
import { EventListPage } from './features/events/EventListPage';
import { EventPage } from './features/events/EventPage';
import { usePushDelivery } from './features/activity/usePush';

const EventEditorPage = lazy(() =>
  import('./features/events/EventEditorPage').then((module) => ({
    default: module.EventEditorPage,
  })),
);
const ActivityPage = lazy(() =>
  import('./features/activity/ActivityPage').then((module) => ({ default: module.ActivityPage })),
);
const ConnectPage = lazy(() =>
  import('./features/connect/ConnectPage').then((module) => ({ default: module.ConnectPage })),
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

const HostRoutes = () => {
  usePushDelivery();
  return (
    <IonRouterOutlet>
      <Route path="/" element={<EventListPage />} />
      <Route path="/new" element={<EventEditorPage />} />
      <Route path="/events/:id" element={<EventPage />} />
      <Route path="/events/:id/edit" element={<EventEditorPage />} />
      <Route path="/events/:id/next" element={<EventEditorPage next />} />
      <Route path="/activity" element={<ActivityPage />} />
      <Route path="/connect" element={<ConnectPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </IonRouterOutlet>
  );
};

/** Signing in keeps the address, so a deep link lands where it pointed. */
const VisitorRoutes = () => (
  <IonRouterOutlet>
    <Route path="*" element={<SignInPage />} />
  </IonRouterOutlet>
);

/** The host app. Guests never load it: invites are served whole at /e/. */
export function App() {
  const { host, isLoading, isError, retry } = useSession();
  return (
    <IonApp>
      <LoadState isLoading={isLoading} isError={isError} onRetry={retry}>
        <IonReactRouter>
          <Suspense>{host ? <HostRoutes /> : <VisitorRoutes />}</Suspense>
        </IonReactRouter>
      </LoadState>
    </IonApp>
  );
}
