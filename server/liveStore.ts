import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import outputs from '../amplify_outputs.json';
import { noBanners, s3Banners, type BannerStore } from './banners';
import { createInviteStore } from './inviteStore';

/** The deployed tables, reached with whatever role the server runs as. */
export function liveStore() {
  const client = new DynamoDBClient({ region: outputs.data.aws_region });
  return createInviteStore(DynamoDBDocumentClient.from(client), outputs.custom);
}

/** The banners bucket; a backend from before banners existed has none. */
export function liveBanners(): BannerStore {
  const custom: Record<string, string | undefined> = outputs.custom;
  const bucket = custom.bannerBucket;
  return bucket ? s3Banners(bucket, outputs.data.aws_region) : noBanners;
}
