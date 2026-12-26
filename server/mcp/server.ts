import { McpServer } from '@modelcontextprotocol/server';
import type { HostIdentity } from '../connect/host';
import type { HostEvents } from '../hostEvents';
import { describeEvent } from './describe';
import { registerReads } from './reads';
import { registerWrites } from './writes';

const INSTRUCTIONS =
  'yall makes event invites. Create an event, then give the host its invite_link to text to people: it opens with no app or account, and guests reply on it. ' +
  'yall never messages guests itself, so after changing or canceling an event, tell the host to let people know.';

/** What every tool works with: one host's events, and how to talk about them. */
function hostTools(events: HostEvents, { owner, hostName }: HostIdentity, origin: string) {
  return {
    events,
    owner,
    hostName,
    describe: (event: Parameters<typeof describeEvent>[0]) => describeEvent(event, origin),
    answer: (value: object) => ({
      content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
    }),
    find: async (id: string) => {
      const event = await events.get(owner, id);
      if (!event) throw new Error('No event of yours has that id. Use list_events to find it.');
      return event;
    },
  };
}

export type HostTools = ReturnType<typeof hostTools>;

/** The tools, acting for one host. Made fresh for each request, so there is no shared state. */
export function createMcpServer(events: HostEvents, host: HostIdentity, origin: string): McpServer {
  const server = new McpServer(
    { name: 'yall', title: 'yall', version: '1.0.0' },
    { instructions: INSTRUCTIONS },
  );
  const tools = hostTools(events, host, origin);
  registerReads(server, tools);
  registerWrites(server, tools);
  return server;
}
