import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';

/** A drawn banner, ready to serve. */
export interface Banner {
  body: Uint8Array<ArrayBuffer>;
  contentType: string;
}

/** Where the muse's banners live. */
export interface BannerStore {
  read(key: string): Promise<Banner | null>;
}

const PREFIX = 'banners/';

/** /b/<file> for a stored key, or empty when there is no banner. */
export const bannerPath = (key: string | undefined): string =>
  key?.startsWith(PREFIX) ? `/b/${key.slice(PREFIX.length)}` : '';

/** The stored key for a /b/ file name; null when the name isn't one the muse would make. */
export const bannerKey = (file: string): string | null =>
  /^[\w-]+\.(png|jpg)$/.test(file) ? `${PREFIX}${file}` : null;

export const contentTypeFor = (key: string): string =>
  key.endsWith('.png') ? 'image/png' : 'image/jpeg';

/** The banners bucket, read with whatever role the server runs as. */
export function s3Banners(bucket: string, region: string): BannerStore {
  const client = new S3Client({ region });
  return {
    async read(key) {
      try {
        const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        const bytes = await object.Body?.transformToByteArray();
        if (!bytes) return null;
        return {
          body: new Uint8Array(bytes),
          contentType: object.ContentType ?? contentTypeFor(key),
        };
      } catch (error) {
        if (error instanceof Error && error.name === 'NoSuchKey') return null;
        throw error;
      }
    },
  };
}

/** No banners at all: every read is a miss. */
export const noBanners: BannerStore = { read: async () => null };
