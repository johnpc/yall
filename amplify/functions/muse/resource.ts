import { defineFunction, secret } from '@aws-amplify/backend';

/**
 * The host's muse: writes the details in a chosen vibe (Claude on Bedrock) and draws a banner
 * (Gemini). Reached only through the two signed-in mutations in the data schema.
 */
export const muse = defineFunction({
  name: 'muse',
  entry: './handler.ts',
  timeoutSeconds: 90,
  memoryMB: 1024,
  resourceGroupName: 'data',
  environment: {
    CLAUDE_MODEL: 'us.anthropic.claude-opus-5-5',
    CLAUDE_REGION: 'us-west-2',
    GEMINI_IMAGE_MODEL: 'gemini-3.1-flash-image',
    GEMINI_API_KEY: secret('GEMINI_API_KEY'),
  },
});
