const APP_ID = 'JW5SC3NYUV.com.johncorser.yall';

/** Lets iOS open invites in the App Clip or app, and save passwords for this domain. */
export const APPLE_APP_SITE_ASSOCIATION = {
  applinks: { details: [{ appIDs: [APP_ID], components: [{ '/': '/e/*', comment: 'Invites' }] }] },
  appclips: { apps: [`${APP_ID}.Clip`] },
  webcredentials: { apps: [APP_ID] },
};
