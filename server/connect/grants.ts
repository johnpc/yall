import { createHash, randomBytes } from 'node:crypto';
import type { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { grantTable, type Grant, type GrantRow } from './grantTable';

const seconds = () => Math.floor(Date.now() / 1000);
const idOf = (secret: string): string => createHash('sha256').update(secret).digest('hex');
/** A client that never got the answer to its refresh may ask again with the old token. */
const GRACE = 60;

/** The row, if it is the right kind and still good. DynamoDB clears expired rows only eventually. */
const live = (row: GrantRow | undefined, kind: Grant['kind']): GrantRow | null =>
  row?.kind === kind && row.expiresAt > seconds() ? row : null;

/** The same row with a minute left, or less if it had less. */
const retired = (row: GrantRow): GrantRow => ({
  ...row,
  expiresAt: Math.min(row.expiresAt, seconds() + GRACE),
});

/** Codes and tokens, stored only as hashes. */
export function createGrants(db: DynamoDBDocumentClient, tableName: string) {
  const table = grantTable(db, tableName);
  return {
    /** Makes a secret worth `grant` for `lifetime` seconds. It is returned once and never stored. */
    async issue(grant: Grant, lifetime: number): Promise<string> {
      const secret = randomBytes(32).toString('base64url');
      await table.save({ ...grant, id: idOf(secret), expiresAt: seconds() + lifetime });
      return secret;
    },
    findAccess: async (secret: string) => live(await table.get(idOf(secret)), 'access'),
    /** Spends a code: removing it is what claims it. */
    takeCode: async (secret: string): Promise<Grant | null> =>
      live(await table.remove(idOf(secret)), 'code'),
    /** Reads a refresh token and retires it, a minute from now. */
    async takeRefresh(secret: string, clientId: string): Promise<Grant | null> {
      const row = live(await table.get(idOf(secret)), 'refresh');
      if (row?.clientId !== clientId) return null;
      await table.save(retired(row));
      return row;
    },
    isConnected: async (owner: string): Promise<boolean> =>
      (await table.byOwner(owner)).some((row) => live(row, 'refresh') !== null),
    async revokeAll(owner: string): Promise<void> {
      await Promise.all((await table.byOwner(owner)).map(({ id }) => table.remove(id)));
    },
  };
}

export type Grants = ReturnType<typeof createGrants>;
