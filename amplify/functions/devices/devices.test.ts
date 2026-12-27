// @vitest-environment node
import { expect, it } from 'vitest';
import { fakeTables } from '../../../e2e/fake/tables';
import { createDevices } from './devices';

const PHONE = 'a'.repeat(64);

it('gives a phone to whoever signed in on it last, and only they can take it off', async () => {
  const devices = createDevices(fakeTables().db, 'devices');
  await devices.remember('june', PHONE);
  await devices.remember('ned', PHONE);
  expect(await devices.of('june')).toEqual([]);
  await devices.forget('june', PHONE);
  expect(await devices.of('ned')).toEqual([PHONE]);
  await devices.forget('ned', PHONE);
  expect(await devices.of('ned')).toEqual([]);
});

it('refuses what can’t be a push token', async () => {
  const devices = createDevices(fakeTables().db, 'devices');
  await expect(devices.remember('june', 'nope')).rejects.toThrow('Not a push token');
});
