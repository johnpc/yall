import { backend } from '../../../lib/backend';

type Answer = Promise<{ errors?: { message: string }[] }>;

/** Neither call may stand in the host's way: a failure is logged, and signing in or deleting goes on. */
async function quietly(call: () => Answer): Promise<void> {
  try {
    const { errors } = await call();
    if (errors?.length) console.error(errors);
  } catch (error) {
    console.error(error);
  }
}

/** Has the server keep what it needs to unlink yall from this Apple Account later. */
export const linkApple = (client: 'app' | 'web', code: string): Promise<void> =>
  quietly(() => backend.mutations.linkApple({ client, code }));

/** Removes yall from the host's Apple Account. Does nothing for hosts who never used Apple. */
export const unlinkApple = (): Promise<void> => quietly(() => backend.mutations.unlinkApple());
