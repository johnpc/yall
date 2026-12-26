import { AnthropicBedrock } from '@anthropic-ai/bedrock-sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import type { Json } from '../../../shared/json';
import { need, text } from './env';
import { asVibe, DETAILS_SYSTEM, detailsPrompt } from './prompts';

const Details = z.object({ description: z.string() });

/** Claude Opus 5.5 on Bedrock writes the blurb, in the vibe the host picked. */
export async function writeDetails(args: Record<string, Json>): Promise<{ description: string }> {
  const client = new AnthropicBedrock({ awsRegion: need('CLAUDE_REGION') });
  const response = await client.messages.parse({
    model: need('CLAUDE_MODEL'),
    max_tokens: 2000,
    output_config: { effort: 'low', format: zodOutputFormat(Details) },
    system: DETAILS_SYSTEM,
    messages: [
      {
        role: 'user',
        content: detailsPrompt({
          title: text(args.title),
          vibe: asVibe(text(args.vibe)),
          when: text(args.when),
          place: text(args.place),
          callLink: text(args.callLink),
          hints: text(args.hints),
        }),
      },
    ],
  });
  if (response.stop_reason !== 'end_turn' || !response.parsed_output)
    throw new Error(`The muse stopped early: ${response.stop_reason}`);
  return { description: response.parsed_output.description.trim() };
}
