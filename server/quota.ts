import { UpdateCommand, type DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import type { Context, MiddlewareHandler } from 'hono';

export const MINUTE = 60;
export const DAY = 24 * 60 * 60;

/** Says yes to the first `max` calls under a key in a window of `seconds`, and no to the rest. */
export type Quota = (key: string, max: number, seconds: number) => Promise<boolean>;

export const unlimited: Quota = async () => true;

/** The bucket a moment falls in, and when DynamoDB may forget the count. */
const bucketOf = (key: string, seconds: number, now: number) => {
  const slot = Math.floor(now / 1000 / seconds);
  return { id: `${key}/${slot}`, expiresAt: (slot + 2) * seconds };
};

/** One row per key and window, counted up in a single conditional write. */
export const dynamoQuota =
  (db: DynamoDBDocumentClient, TableName: string, now = () => Date.now()): Quota =>
  async (key, max, seconds) => {
    const { id, expiresAt } = bucketOf(key, seconds, now());
    try {
      await db.send(
        new UpdateCommand({
          TableName,
          Key: { id },
          UpdateExpression: 'ADD #count :one SET expiresAt = if_not_exists(expiresAt, :expiresAt)',
          ConditionExpression: 'attribute_not_exists(#count) OR #count < :max',
          ExpressionAttributeNames: { '#count': 'count' },
          ExpressionAttributeValues: { ':one': 1, ':max': max, ':expiresAt': expiresAt },
        }),
      );
      return true;
    } catch (error) {
      if (error instanceof Error && error.name === 'ConditionalCheckFailedException') return false;
      throw error;
    }
  };

/** Who is calling, as the platform's proxy says. Without a proxy (dev, tests) everyone is "local". */
const callerOf = (c: Context): string =>
  (c.req.header('x-forwarded-for') ?? '').split(',')[0]?.trim() || 'local';

/** Answers 429 once a caller has used the window's share of a route. */
export const perCaller =
  (quota: Quota, name: string, max: number, seconds: number): MiddlewareHandler =>
  async (c, next) => {
    if (!(await quota(`${name}/${callerOf(c)}`, max, seconds)))
      return c.json({ error: 'slow_down' }, 429, { 'retry-after': String(seconds) });
    await next();
  };
