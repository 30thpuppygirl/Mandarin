import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client, ClientApplication, Collection } from 'discord.js';
import type { ApplicationCommandDataResolvable, ApplicationCommandSubGroup, ChatInputCommandInteraction } from 'discord.js';
import type { Mandarin } from '../types.js';
import meta from '../commands/game/meta.js';
import { registerStartupCommands, retainForwardCommands, syncForwardCommands, withCommandRegistration } from './shoggoth-forward.js';

const alias = { type: 1, name: 'chaos', description: 'Open Chaos Dice', options: [] };
const otherGroup = { type: 2, name: 'other', description: 'Unrelated commands', options: [{ type: 1, name: 'play', description: 'Play' }] };
const make = () => {
  const raw = { ...meta.toJSON(), id: '123', type: 1, options: [...meta.toJSON().options!, otherGroup] };
  let writes = 0, reads = 0;
  const created: ApplicationCommandDataResolvable[] = [];
  const sets: ApplicationCommandDataResolvable[][] = [];
  const commands = {
    create: async (command: ApplicationCommandDataResolvable) => { created.push(structuredClone(command)); },
    set: async (payload: ApplicationCommandDataResolvable[]) => { sets.push(structuredClone(payload)); },
    fetch: async (options: { cache: boolean; withLocalizations: boolean }) => {
      assert.deepEqual(options, { cache: false, withLocalizations: true });
      reads++;
      return new Collection<string, { id: string; type: number; name: string }>([
        ['123', structuredClone(raw)],
        ['789', { id: '789', type: 1, name: 'unrelated' }],
      ]);
    },
    edit: async (id: string, { options }: { options: typeof raw.options }) => {
      assert.equal(id, '123');
      writes++; raw.options = structuredClone(options); return raw;
    },
  };
  const client = { application: { id: '456', commands } } as unknown as Mandarin;
  const interaction = { id: '100', user: { id: '200' }, commandName: 'game',
    options: { getSubcommandGroup: () => 'shoggoth', getSubcommand: () => 'sync' } } as unknown as ChatInputCommandInteraction;
  const manifest = { version: 1, requestId: '100', user: '200', commands: [alias] };
  return { raw, client, interaction, manifest, commands, created, sets, writes: () => writes, reads: () => reads };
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
  x.commands.fetch = async () => { throw Error('Discord unavailable'); };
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


const moderation = { name: 'moderate', description: 'Moderation commands', type: 1 } as const;
const badges = { name: 'badge', description: 'Manage badges', type: 1 } as const;

test('normal startup uses one bulk registration with retained aliases and all other commands', async () => {
  const x = make();
  await syncForwardCommands(x.client, x.interaction, x.manifest);
  const game = meta.toJSON();
  const payload = [game, moderation, badges];
  await registerStartupCommands(x.client, payload);
  assert.equal(x.sets.length, 1);
  assert.deepEqual(x.sets[0], payload);
  assert.deepEqual(game.options, [x.raw.options[0]]);
  assert.deepEqual(x.created, []);
});

test('failed alias lookup upserts unrelated commands without touching /game', async () => {
  const x = make();
  await syncForwardCommands(x.client, x.interaction, x.manifest);
  const get = x.commands.fetch;
  const before = structuredClone(x.raw);
  x.commands.fetch = async () => { throw Error('Discord command lookup unavailable'); };
  await registerStartupCommands(x.client, [meta.toJSON(), moderation, badges]);
  assert.deepEqual(x.created, [moderation, badges]);
  assert.equal(x.sets.length, 0);
  assert.equal(x.writes(), 1);
  assert.deepEqual(x.raw, before);

  x.commands.fetch = get;
  await registerStartupCommands(x.client, [meta.toJSON(), moderation, badges]);
  assert.equal(x.sets.length, 1);
  assert.deepEqual((x.sets[0][0] as ReturnType<typeof meta.toJSON>).options, [before.options[0]]);
});

test('one failed fallback upsert does not block the remaining commands', async () => {
  const x = make();
  x.commands.fetch = async () => { throw Error('Lookup unavailable'); };
  const create = x.commands.create;
  x.commands.create = async (command) => {
    if ('name' in command && command.name === moderation.name) throw Error('Invalid moderation command');
    await create(command);
  };
  await registerStartupCommands(x.client, [meta.toJSON(), moderation, badges]);
  assert.deepEqual(x.created, [badges]);
  assert.equal(x.sets.length, 0);
  assert.equal(x.writes(), 0);
});

test('invalid registered aliases also take the non-destructive fallback', async () => {
  const x = make();
  const group = x.raw.options[0] as ApplicationCommandSubGroup;
  group.options = [...group.options!, { type: 1, name: 'invalid', description: 'Invalid', options: [{ type: 3, name: 'text', description: 'Text' }] }];
  const before = structuredClone(x.raw);
  await registerStartupCommands(x.client, [meta.toJSON(), moderation]);
  assert.deepEqual(x.created, [moderation]);
  assert.equal(x.sets.length, 0);
  assert.deepEqual(x.raw, before);
});

test('failed bulk registration does not start a second set of writes', async () => {
  const x = make();
  x.commands.set = async () => { throw Error('Bulk registration failed'); };
  await assert.rejects(registerStartupCommands(x.client, [meta.toJSON(), moderation]));
  assert.deepEqual(x.created, []);
  assert.equal(x.writes(), 0);
});


test('Discord command manager preserves localization, choices and bounds when updating /game', async () => {
  const client = new Client({ intents: [] }) as Mandarin;
  // Simulate Discord's ready application without opening a Gateway connection.
  Object.defineProperty(client, 'application', {
    value: Reflect.construct(ClientApplication, [client, { id: '456', name: 'Mandarin test', description: 'Test' }]),
  });
  const other = {
    type: 2, name: 'other', description: 'Unrelated group',
    name_localizations: { fr: 'autre' },
    options: [{
      type: 1, name: 'play', description: 'Play',
      options: [{ type: 4, name: 'rounds', description: 'Rounds', required: true, min_value: 1, max_value: 9 },
        { type: 3, name: 'mode', description: 'Mode', required: false,
          choices: [{ name: 'Normal', value: 'normal' }] }],
    }],
  };
  const raw = {
    ...JSON.parse(JSON.stringify(meta.toJSON())), id: '123', application_id: '456', type: 1,
  };
  raw.options.push(other);
  const before = structuredClone(raw);
  let writes = 0;
  client.rest.get = (async () => [structuredClone(raw)]) as typeof client.rest.get;
  client.rest.patch = (async (route: string, { body }: { body: { options: typeof raw.options } }) => {
    assert.match(route, /applications\/456\/commands\/123$/);
    writes++;
    raw.options = JSON.parse(JSON.stringify(body.options));
    return structuredClone(raw);
  }) as typeof client.rest.patch;
  const { interaction, manifest } = make();
  try {
    await syncForwardCommands(client, interaction, manifest);
    assert.equal(writes, 1);
    assert.deepEqual(raw.options[1], before.options[1]);
    const holdem = raw.options[0].options.find((command: { name: string }) => command.name === 'holdem');
    const oldHoldem = before.options[0].options.find((command: { name: string }) => command.name === 'holdem');
    assert.deepEqual(holdem, oldHoldem);
    assert.deepEqual(raw.options[0].options.at(-1), alias);
    await syncForwardCommands(client, interaction, manifest);
    assert.equal(writes, 1);
    const payload = [meta.toJSON()];
    await retainForwardCommands(client, payload);
    assert.equal((payload[0].options![0] as ApplicationCommandSubGroup).options!.at(-1)!.name, alias.name);
  } finally {
    client.destroy();
  }
});
