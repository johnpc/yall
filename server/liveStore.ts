import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import outputs from '../amplify_outputs.json';
import { createInviteStore } from './inviteStore';

/** The deployed tables, reached with whatever role the server runs as. */
export function liveStore() {
  const client = new DynamoDBClient({ region: outputs.data.aws_region });
  return createInviteStore(DynamoDBDocumentClient.from(client), outputs.custom);
}
