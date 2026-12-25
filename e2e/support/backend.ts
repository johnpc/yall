import { existsSync, readFileSync } from 'node:fs';
import { createClient } from '@aws-amplifygen3/backend-client-js';
import type { Database, EventDetails } from '../../shared/database';
import { isJsonObject, readString, type Json } from '../../shared/json';

/** The local stack's address, as `local run` recorded it. These tests never run anywhere else. */
function localEndpoint(): string {
  const state: Json = existsSync('amplify.local.json')
    ? JSON.parse(readFileSync('amplify.local.json', 'utf8'))
    : null;
  const local = isJsonObject(state) && isJsonObject(state.local) ? state.local : {};
  return readString(local, 'endpoint') || 'http://localhost:3001';
}

const connect = () => createClient<Database>(localEndpoint(), 'hpk_v1.local');

export const PASSWORD = 'local-stack-only-1';
export const newEmail = () => `host-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

const HOUR = 3_600_000;

/** Signs up a host of its own and throws an event in five days. */
export async function throwEvent(title: string, place: string) {
  const host = connect();
  await host.auth.signUp.email({ email: newEmail(), password: PASSWORD, name: 'June Park' });
  const start = Date.now() + 5 * 24 * HOUR;
  const details: EventDetails = {
    title,
    host_name: 'June Park',
    description: '',
    location_name: place,
    address: '',
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(start + 3 * HOUR).toISOString(),
    time_zone: 'America/Detroit',
    theme: 'porch',
    show_guest_list: true,
  };
  const { data, error } = await host.from('events').insert(details).select('id, slug').single();
  if (!data) throw new Error(error?.message);
  const cancel = async () => {
    await host.from('events').update({ canceled: true }).eq('id', data.id);
  };
  return { slug: data.slug, cancel };
}
