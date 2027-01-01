import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlagsBitField } from 'discord.js';
import { applyEffects } from './shoggoth.js';

process.env.SHOGGOTH_API_URL = 'http://localhost:1234';
process.env.SHOGGOTH_API_KEY = 'test-only';
const payload = { embeds: [{ title: 'Game board' }], components: [], flags: 0 };
const move = {
  kind: 'replaceBoard' as const, channel: '3', message: '100',
  revision: 1, placeholder: 'api-test', payload,
};

function channelMock(latest: string, bindStatus: number | 'lost' | (number | 'lost')[] = 200, options: { sendFails?: boolean; oldDeleteFails?: boolean; author?: string } = {}) {
  const calls: string[] = [];
  const flags = new MessageFlagsBitField(0);
  const old = {
    id: '100', author: { id: options.author ?? '10' }, flags,
    async delete() { calls.push('delete-old'); if (options.oldDeleteFails) throw Error('Denied'); },
    async edit(body: any) { calls.push('edit-old'); if (options.oldDeleteFails) assert.deepEqual(body.components, []); },
  };
  const message = { id: '102', flags, async delete() { calls.push('delete-new'); } };
  const channel = {
    guildId: '2', isTextBased: () => true,
    messages: { fetch: async (target: any) => typeof target === 'string'
      ? old : (calls.push('check-newest'), { first: () => ({ id: latest }) }) },
    async send(body: any) {
      calls.push('send');
      assert.deepEqual(body.allowedMentions, { parse: [] });
      if (options.sendFails) throw Error('Denied');
      return message;
    },
  };
  const client = { user: { id: '10' }, channels: { fetch: async () => channel } };
  const interaction = {
    id: '99', guildId: '2', channelId: '3', user: { id: '1' },
    memberPermissions: { has: () => false },
    message: old, deferred: true, replied: false,
    async editReply() { calls.push('edit-reply'); },
  };
  const previousFetch = globalThis.fetch;
  let attempts = 0;
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    assert.equal(body.kind, 'bind');
    assert.equal(body.message, '102');
    assert.equal(body.previousMessage, '100');
    assert.equal(body.requestId, '102');
    assert.equal(body.revision, 1);
    calls.push('bind');
    const status = Array.isArray(bindStatus) ? bindStatus[attempts++] : bindStatus;
    if (status === undefined) throw Error('Unexpected extra bind request');
    if (status === 'lost') throw Error('Network timeout');
    return new Response(JSON.stringify({ effects: [] }), { status });
  };
  return { calls, client, interaction, restore: () => { globalThis.fetch = previousFetch; } };
}
test('same board is latest: update in place without sending or binding', async () => {
  const m = channelMock('100');
  try {
    await applyEffects(m.client as any, m.interaction as any, [{ kind: 'update', payload }, move], true);
    assert.deepEqual(m.calls, ['edit-reply', 'check-newest']);
  } finally { m.restore(); }
});
test('newer chat: send, bind, then delete the old board', async () => {
  const m = channelMock('101');
  try {
    await applyEffects(m.client as any, m.interaction as any, [{ kind: 'update', payload }, move], true);
    assert.deepEqual(m.calls, ['edit-reply', 'check-newest', 'send', 'bind', 'delete-old']);
  } finally { m.restore(); }
});
test('rejected binding: discard only the new board', async () => {
  for (const status of [400, 409]) {
    const m = channelMock('101', status);
    try {
      await applyEffects(m.client as any, m.interaction as any, [move], true);
      assert.deepEqual(m.calls, ['check-newest', 'send', 'bind', 'delete-new']);
    } finally { m.restore(); }
  }
});
test('ambiguous binding: retry once and do not delete either board', async () => {
  const m = channelMock('101', 'lost');
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, ['check-newest', 'send', 'bind', 'bind']);
  } finally { m.restore(); }
});
test('a lost response followed by a successful retry deletes only the old board', async () => {
  const m = channelMock('101', ['lost', 200]);
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, ['check-newest', 'send', 'bind', 'bind', 'delete-old']);
  } finally { m.restore(); }
});
test('a lost response followed by a rejection retains both boards', async () => {
  const m = channelMock('101', ['lost', 409]);
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, ['check-newest', 'send', 'bind', 'bind']);
  } finally { m.restore(); }
});
test('send failure leaves original board in place', async () => {
  const m = channelMock('101', 200, { sendFails: true });
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, ['check-newest', 'send']);
  } finally { m.restore(); }
});
test('old deletion failure removes stale controls', async () => {
  const m = channelMock('101', 200, { oldDeleteFails: true });
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, ['check-newest', 'send', 'bind', 'delete-old', 'edit-old']);
  } finally { m.restore(); }
});
test('never move another bot’s message or a private payload', async () => {
  const m = channelMock('101', 200, { author: '11' });
  try {
    await applyEffects(m.client as any, m.interaction as any, [move], true);
    assert.deepEqual(m.calls, []);
  } finally { m.restore(); }
  const p = channelMock('101');
  try {
    await applyEffects(p.client as any, p.interaction as any, [{ ...move, payload: { ...payload, flags: 64 } }], true);
    assert.deepEqual(p.calls, ['check-newest']);
  } finally { p.restore(); }
});
