import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { createLinks } from '../apple-links/links';
import { need } from '../muse/env';
import { createEraser } from './erase';

/** What AppSync sends. The host comes from their verified token, never from the arguments. */
interface EraseEvent {
  identity: { sub: string; username: string };
}

export const handler = async ({ identity }: EraseEvent): Promise<boolean> => {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient());
  const links = createLinks(db, need('LINK_TABLE'), {
    teamId: need('APPLE_TEAM_ID'),
    keyId: need('APPLE_KEY_ID'),
    privateKey: need('APPLE_SIGN_IN_KEY'),
  });
  const erase = createEraser({
    db,
    s3: new S3Client(),
    cognito: new CognitoIdentityProviderClient(),
    tables: {
      events: need('EVENT_TABLE'),
      rsvps: need('RSVP_TABLE'),
      guests: need('GUEST_TABLE'),
      grants: need('GRANT_TABLE'),
      devices: need('DEVICE_TABLE'),
    },
    bucket: need('BANNER_BUCKET'),
    userPoolId: need('USER_POOL_ID'),
    unlinkApple: (sub) => links.unlink(sub),
  });
  await erase(identity);
  return true;
};
