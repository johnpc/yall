import type { Permission } from '../../src/features/activity/pushApi';

/** Browsers get no notifications, as in production. */
export const readPermission = async (): Promise<Permission> => 'none';
export const askPermission = async (): Promise<Permission> => 'none';
export const startPush = () => () => undefined;
export const forgetDevice = async () => undefined;
