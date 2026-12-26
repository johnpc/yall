import { defineStorage } from '@aws-amplify/backend';

/** Banners the muse draws. Only the muse writes here and only the invite server reads: guests get them through /b/. */
export const storage = defineStorage({ name: 'yallBanners' });
