import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { DAY, dynamoQuota } from '../../../server/quota';
import { MUSE_DAILY, MUSE_RESTING } from '../../../shared/muse';
import { makeBanner } from './banner';
import { writeDetails } from './details';
import { argsOf, fieldOf, need, type ResolverEvent } from './env';

/** One function, two mutations: AppSync says which in `info.fieldName`. */
export const handler = async (event: ResolverEvent) => {
  // Each call costs real money, so a host gets a day's share of both tools together.
  const quota = dynamoQuota(DynamoDBDocumentClient.from(new DynamoDBClient()), need('QUOTA_TABLE'));
  if (!(await quota(`muse/${event.identity?.sub ?? 'nobody'}`, MUSE_DAILY, DAY)))
    throw new Error(MUSE_RESTING);
  const field = fieldOf(event);
  if (field === 'writeDetails') return writeDetails(argsOf(event));
  if (field === 'makeBanner') return makeBanner(argsOf(event));
  throw new Error(`The muse doesn’t do ${field}`);
};
