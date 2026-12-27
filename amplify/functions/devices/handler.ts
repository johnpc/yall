import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { ownerOf, type Account } from '../erase-account/erase';
import { need } from '../muse/env';
import { createDevices } from './devices';

/** What AppSync sends. The host comes from their verified token, never from the arguments. */
interface DeviceEvent {
  arguments: { token: string; keep: boolean };
  identity: Account;
}

export const handler = async ({
  arguments: { token, keep },
  identity,
}: DeviceEvent): Promise<boolean> => {
  const devices = createDevices(
    DynamoDBDocumentClient.from(new DynamoDBClient()),
    need('DEVICE_TABLE'),
  );
  const owner = ownerOf(identity);
  await (keep ? devices.remember(owner, token) : devices.forget(owner, token));
  return true;
};
