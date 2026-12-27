import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.johncorser.yall',
  appName: 'yall',
  webDir: 'dist',
  // A reply that comes in while the app is open still shows as a banner.
  plugins: { PushNotifications: { presentationOptions: ['banner', 'list', 'sound'] } },
};

export default config;
