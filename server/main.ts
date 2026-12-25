import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createInviteStore } from './inviteStore';

const app = createApp({ store: createInviteStore(), appStoreId: process.env.APPLE_APP_STORE_ID });

serve({
  fetch: app.fetch,
  hostname: process.env.HOST ?? '127.0.0.1',
  port: Number(process.env.PORT ?? 3000),
});
