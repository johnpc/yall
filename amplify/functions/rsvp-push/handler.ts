import { DynamoDBClient, type AttributeValue } from '@aws-sdk/client-dynamodb';
import { SNSClient } from '@aws-sdk/client-sns';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { unmarshall } from '@aws-sdk/util-dynamodb';
import type { RsvpItem } from '../../../server/items';
import { createDevices } from '../devices/devices';
import { need } from '../muse/env';
import { createNotifier } from './notifier';
import { snsPush } from './pusher';

type Image = Record<string, AttributeValue>;
interface ReplyStream {
  Records: { dynamodb?: { OldImage?: Image; NewImage?: Image } }[];
}

const rowOf = (image: Image | undefined): RsvpItem | undefined =>
  image && (unmarshall(image) as RsvpItem);

export const handler = async ({ Records }: ReplyStream): Promise<void> => {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient());
  const notify = createNotifier({
    db,
    eventTable: need('EVENT_TABLE'),
    devices: createDevices(db, need('DEVICE_TABLE')),
    push: snsPush(new SNSClient(), need('PLATFORM_ARN')),
  });
  for (const { dynamodb } of Records)
    await notify({ before: rowOf(dynamodb?.OldImage), after: rowOf(dynamodb?.NewImage) });
};
