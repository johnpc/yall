import { createClient } from '@aws-amplifygen3/backend-client-js';
import type { Database } from '../../shared/database';

/** One client for sign-in and data: once signed in, every query runs as that host. */
export const backend = createClient<Database>(
  import.meta.env.AMPLIFY_BACKEND_URL,
  import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
);
