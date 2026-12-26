// @vitest-environment node
import { Hono } from 'hono';
import { describe, expect, it, vi } from 'vitest';
import { fakeTables } from '../e2e/fake/tables';
import { DAY, dynamoQuota, MINUTE, perCaller, unlimited } from './quota';

const at = (iso: string) => new Date(iso).getTime();

describe('a quota', () => {
  it('allows the window’s share and refuses the rest, per key', async () => {
    const { db } = fakeTables();
    const quota = dynamoQuota(db, 'quota', () => at('2027-01-10T12:00:10Z'));
    const answers = [];
    for (let i = 0; i < 4; i += 1) answers.push(await quota('oauth/1.2.3.4', 3, MINUTE));
    expect(answers).toEqual([true, true, true, false]);
    expect(await quota('oauth/5.6.7.8', 3, MINUTE)).toBe(true);
  });

  it('starts over with the next window, and lets DynamoDB forget the old count', async () => {
    const { db, quota: rows } = fakeTables();
    let now = at('2027-01-10T12:00:59Z');
    const quota = dynamoQuota(db, 'quota', () => now);
    expect(await quota('muse/june', 1, MINUTE)).toBe(true);
    expect(await quota('muse/june', 1, MINUTE)).toBe(false);
    now = at('2027-01-10T12:01:00Z');
    expect(await quota('muse/june', 1, MINUTE)).toBe(true);
    const [first] = [...rows.values()];
    // Two windows on: the row is useless the moment its window ends, and gone soon after.
    expect(first?.expiresAt).toBe(at('2027-01-10T12:02:00Z') / 1000);
  });

  it('counts days in whole days', async () => {
    const { db, quota: rows } = fakeTables();
    const quota = dynamoQuota(db, 'quota', () => at('2027-01-10T23:59:00Z'));
    await quota('muse/june', 50, DAY);
    expect([...rows.keys()]).toEqual([
      `muse/june/${Math.floor(at('2027-01-10T00:00:00Z') / 1000 / DAY)}`,
    ]);
  });

  it('passes other trouble on instead of calling it a refusal', async () => {
    const { db } = fakeTables();
    db.send = vi.fn(async () => {
      throw new Error('ProvisionedThroughputExceededException');
    }) as never;
    await expect(dynamoQuota(db, 'quota')('k', 1, MINUTE)).rejects.toThrow('Provisioned');
  });

  it('is unlimited when nothing counts', async () => {
    expect(await unlimited('anything', 0, MINUTE)).toBe(true);
  });
});

describe('per caller', () => {
  const appWith = (quota = dynamoQuota(fakeTables().db, 'quota')) => {
    const app = new Hono();
    app.use('/token', perCaller(quota, 'oauth', 2, MINUTE));
    app.post('/token', (c) => c.json({ ok: true }));
    return (from?: string) =>
      app.request('http://x/token', {
        method: 'POST',
        headers: from ? { 'x-forwarded-for': from } : {},
      });
  };

  it('tells one address to slow down without touching another', async () => {
    const post = appWith();
    expect((await post('203.0.113.9, 10.0.0.1')).status).toBe(200);
    expect((await post('203.0.113.9')).status).toBe(200);
    const refused = await post('203.0.113.9');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBe('60');
    expect(await refused.json()).toEqual({ error: 'slow_down' });
    expect((await post('198.51.100.2')).status).toBe(200);
  });

  it('puts everyone without a proxy in one bucket', async () => {
    const post = appWith();
    await post();
    await post();
    expect((await post()).status).toBe(429);
  });
});
