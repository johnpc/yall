import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import outputs from '../amplify_outputs.json';
import { noBanners, s3Banners, type BannerStore } from './banners';
import { createGrants } from './connect/grants';
import { cognitoHosts } from './connect/host';
import { createHostEvents } from './hostEvents';
import { createInviteStore } from './inviteStore';
import { dynamoQuota, unlimited } from './quota';

/** The deployed tables, reached with whatever role the server runs as. */
const connect = () =>
  DynamoDBDocumentClient.from(new DynamoDBClient({ region: outputs.data.aws_region }));

export const liveStore = () => createInviteStore(connect(), outputs.custom);

export function liveMcp() {
  const { aws_region, user_pool_id, user_pool_client_id } = outputs.auth;
  const db = connect();
  // A backend from before rate limits has no counter table.
  const custom: Record<string, string | undefined> = outputs.custom;
  return {
    events: createHostEvents(db, outputs.custom),
    grants: createGrants(db, outputs.custom.grantTable),
    verifyHost: cognitoHosts(aws_region, user_pool_id, user_pool_client_id),
    quota: custom.quotaTable ? dynamoQuota(db, custom.quotaTable) : unlimited,
  };
}

/** The banners bucket; a backend from before banners existed has none. */
export function liveBanners(): BannerStore {
  const custom: Record<string, string | undefined> = outputs.custom;
  const bucket = custom.bannerBucket;
  return bucket ? s3Banners(bucket, outputs.data.aws_region) : noBanners;
}
