import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChatInputCommandInteraction, Client } from 'discord.js';
import meta from '../commands/game/meta.js';
import { retainForwardCommands, syncForwardCommands, withCommandRegistration } from './shoggoth-forward.js';

const alias = { type: 1, name: 'chaos', description: 'Open Chaos Dice', options: [] };
const otherGroup = { type: 2, name: 'other', description: 'Unrelated commands', options: [{ type: 1, name: 'play', description: 'Play' }] };
const make = () => {
  const raw = { ...meta.toJSON(), id: '123', type: 1, options: [...meta.toJSON().options!, otherGroup] };
  let writes = 0, reads = 0;
  const client = { application: { id: '456' }, rest: {
    get: async () => { reads++; return [structuredClone(raw), { id: '789', type: 1, name: 'unrelated' }]; },
    patch: async (route: string, { body }: { body: { options: typeof raw.options } }) => {
      assert.match(route, /applications\/456\/commands\/123$/);
      writes++; raw.options = structuredClone(body.options); return raw;
    },
  } } as unknown as Client;
  const interaction = { id: '100', user: { id: '200' }, commandName: 'game',
    options: { getSubcommandGroup: () => 'shoggoth', getSubcommand: () => 'sync' } } as unknown as ChatInputCommandInteraction;
  const manifest = { version: 1, requestId: '100', user: '200', commands: [alias] };
  return { raw, client, interaction, manifest, writes: () => writes, reads: () => reads };
};

test('manual sync edits /game only, preserves pinned commands, and is idempotent', async () => {
  const x = make();
  const before = structuredClone(x.raw.options[0]);
  assert.match(await syncForwardCommands(x.client, x.interaction, x.manifest), /synced/);
  assert.equal(x.writes(), 1);
  const group = x.raw.options[0] as typeof otherGroup;
  assert.deepEqual(group.options.slice(0, -1), (before as typeof otherGroup).options);
  assert.deepEqual(group.options.at(-1), alias);
  assert.deepEqual(x.raw.options[1], otherGroup);
  assert.match(await syncForwardCommands(x.client, x.interaction, x.manifest), /up to date/);
  assert.equal(x.writes(), 1);
  await syncForwardCommands(x.client, x.interaction, { ...x.manifest, commands: [] });
  assert.deepEqual(x.raw.options[0], before);
});

test('registered aliases survive startup without calling Shoggoth', async () => {
  const x = make();
  await syncForwardCommands(x.client, x.interaction, x.manifest);
  const payload = [meta.toJSON()];
  await retainForwardCommands(x.client, payload);
  assert.deepEqual(payload[0].options, [x.raw.options[0]]);
  assert.equal(x.reads(), 2);
  assert.equal(x.writes(), 1);
});

test('invalid manifests cannot register commands or replace core names', async () => {
  const x = make();
  for (const manifest of [
    { ...x.manifest, version: 2 },
    { ...x.manifest, user: '999' },
    { ...x.manifest, requestId: '999' },
    { ...x.manifest, commands: [{ ...alias, name: 'fight' }] },
    { ...x.manifest, commands: [alias, alias] },
    { ...x.manifest, commands: [{ ...alias, type: 2 }] },
    { ...x.manifest, commands: [{ ...alias, options: [{ name: 'bad' }] }] },
    { ...x.manifest, commands: Array.from({ length: 15 }, (_, i) => ({ ...alias, name: 'game-' + i })) },
  ]) await assert.rejects(syncForwardCommands(x.client, x.interaction, manifest));
  assert.equal(x.writes(), 0);
  assert.equal(x.reads(), 0);
});

test('failed startup read does not mutate the command payload', async () => {
  const x = make();
  x.client.rest.get = async () => { throw Error('Discord unavailable'); };
  const payload = [meta.toJSON()], copy = structuredClone(payload);
  await assert.rejects(retainForwardCommands(x.client, payload));
  assert.deepEqual(payload, copy);
});

test('startup and sync use a serialized registration queue even after failure', async () => {
  const sequence: string[] = [];
  const a = withCommandRegistration(async () => { sequence.push('a'); await Promise.resolve(); sequence.push('a done'); throw Error('failed'); });
  const b = withCommandRegistration(async () => { sequence.push('b'); });
  await assert.rejects(a);
  await b;
  assert.deepEqual(sequence, ['a', 'a done', 'b']);
});
