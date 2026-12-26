import type { McpServer } from '@modelcontextprotocol/server';
import { changesFrom, newEventFrom } from './fields';
import { EventChange, EventId, NewEvent } from './schema';
import type { HostTools } from './server';

const ADDS = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };
const CHANGES = { ...ADDS, idempotentHint: true };

export function registerWrites(server: McpServer, tools: HostTools): void {
  const { events, owner, hostName, answer, describe, find } = tools;
  server.registerTool(
    'create_event',
    {
      title: 'Create an event',
      description: 'Creates an event and returns its invite link, ready to text to guests.',
      inputSchema: NewEvent,
      annotations: ADDS,
    },
    async (input) => answer(describe(await events.create(owner, newEventFrom(input, hostName)))),
  );
  server.registerTool(
    'update_event',
    {
      title: 'Change an event',
      description:
        'Changes only the fields given. The invite link stays the same and shows the change within a minute.',
      inputSchema: EventChange,
      annotations: CHANGES,
    },
    async ({ event_id, ...input }) => {
      const event = await find(event_id);
      return answer(describe(await events.update(event, changesFrom(input, event))));
    },
  );

  const setCanceled =
    (canceled: boolean) =>
    async ({ event_id }: { event_id: string }) =>
      answer(describe(await events.update(await find(event_id), { canceled })));
  server.registerTool(
    'cancel_event',
    {
      title: 'Cancel an event',
      description:
        'Marks the event canceled: the invite says so and stops taking replies. Replies are kept, and restore_event undoes it.',
      inputSchema: EventId,
      annotations: { ...CHANGES, destructiveHint: true },
    },
    setCanceled(true),
  );
  server.registerTool(
    'restore_event',
    {
      title: 'Bring back a canceled event',
      description: 'Undoes cancel_event.',
      inputSchema: EventId,
      annotations: CHANGES,
    },
    setCanceled(false),
  );
}
