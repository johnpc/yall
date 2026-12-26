import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { need } from '../muse/env';
import type { ClientName } from './apple';
import { createLinks } from './links';

/** What AppSync sends. The host comes from their verified token, never from the arguments. */
interface LinkEvent {
  fieldName: string;
  arguments: { code?: string; client?: string };
  identity: { sub: string };
}

const isClient = (name: string | undefined): name is ClientName => name === 'app' || name === 'web';

export const handler = async ({
  fieldName,
  arguments: args,
  identity,
}: LinkEvent): Promise<boolean> => {
  const key = {
    teamId: need('APPLE_TEAM_ID'),
    keyId: need('APPLE_KEY_ID'),
    privateKey: need('APPLE_SIGN_IN_KEY'),
  };
  const links = createLinks(
    DynamoDBDocumentClient.from(new DynamoDBClient()),
    need('LINK_TABLE'),
    key,
  );
  if (fieldName === 'unlinkApple') await links.unlink(identity.sub);
  else if (fieldName === 'linkApple' && args.code && isClient(args.client))
    await links.link(identity.sub, args.client, args.code);
  else throw new Error(`Nothing to do for ${fieldName}`);
  return true;
};
