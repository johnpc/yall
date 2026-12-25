const APP_ID = 'JW5SC3NYUV.com.johncorser.yall';

/**
 * Lets iOS open invites in the App Clip, and save passwords for this domain. No `applinks`:
 * the full app is for hosts, so it must not take over invites its owner receives.
 */
export const APPLE_APP_SITE_ASSOCIATION = {
  appclips: { apps: [`${APP_ID}.Clip`] },
  webcredentials: { apps: [APP_ID] },
};
