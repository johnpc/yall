import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { Json } from '../../../shared/json';
import { need, text } from './env';
import { asVibe, bannerPrompt } from './prompts';

const Image = z.object({
  candidates: z.array(
    z.object({
      content: z.object({
        parts: z.array(
          z.object({ inlineData: z.object({ mimeType: z.string(), data: z.string() }).optional() }),
        ),
      }),
    }),
  ),
});

/** Gemini draws the banner; it lands in the banners bucket under a fresh key. */
export async function makeBanner(args: Record<string, Json>): Promise<{ key: string }> {
  const model = need('GEMINI_IMAGE_MODEL');
  const prompt = bannerPrompt(text(args.title), asVibe(text(args.vibe)), text(args.theme));
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': need('GEMINI_API_KEY') },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '16:9' } },
      }),
    },
  );
  if (!response.ok) throw new Error(`Gemini answered ${response.status}`);
  const body = Image.parse(await response.json());
  const part = body.candidates[0]?.content.parts.find((p) => p.inlineData);
  if (!part?.inlineData) throw new Error('Gemini returned no image');
  const key = `banners/${randomUUID()}.${part.inlineData.mimeType === 'image/png' ? 'png' : 'jpg'}`;
  await new S3Client({}).send(
    new PutObjectCommand({
      Bucket: need('BANNER_BUCKET'),
      Key: key,
      Body: Buffer.from(part.inlineData.data, 'base64'),
      ContentType: part.inlineData.mimeType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  );
  return { key };
}
