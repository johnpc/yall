import { serve } from '@hono/node-server';
import shell from '../dist/index.html?raw';
import { createApp } from './app';
import { liveBanners, liveStore } from './liveStore';

const app = createApp({
  store: liveStore(),
  banners: liveBanners(),
  appStoreId: process.env.APPLE_APP_STORE_ID,
  shell,
});

// Amplify Hosting sends traffic to port 3000.
serve({ fetch: app.fetch, port: 3000 });
