import { MessageFlags, MessageFlagsBitField } from 'discord.js';
import type { Client, InteractionReplyOptions, RepliableInteraction } from 'discord.js';

export type ShoggothRequest = {
  requestId: string;
  user: string;
  guild: string | null;
  channel: string | null;
  manager: boolean;
  kind: 'command' | 'button' | 'modal' | 'stringSelect' | 'bind';
  sub?: string;
  options?: Record<string, { id: string; bot: boolean } | string | number | boolean>;
  customId?: string;
  message?: string;
  amount?: string;
  values?: string[];
  fields?: { id: string; bot: boolean }[];
  moveBoard?: boolean;
  placeholder?: string;
  previousMessage?: string;
  revision?: number;
};

export type ShoggothEffect = (
  | { kind: 'refresh'; channel: string; message: string }
  | { kind: 'update' }
  | { kind: 'reply'; placeholder?: string }
  | { kind: 'modal' }
  | { kind: 'commandManifest' }
  | { kind: 'replaceBoard'; channel: string; message: string; placeholder: string; revision: number }
) &
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { payload: any };

class RequestError extends Error {
  readonly status: number;
  constructor(status: number) {
    super('Shoggoth API returned ' + status);
    this.status = status;
  }
}

export async function request(body: ShoggothRequest, timeout = 8000): Promise<ShoggothEffect[]> {
  const base = process.env.SHOGGOTH_API_URL,
    key = process.env.SHOGGOTH_API_KEY;
  if (!base || !key) throw Error('Shoggoth API is not configured.');

  const resp = await fetch(base.replace(/\/+$/, '') + '/v1/interaction', {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + key,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  if (!resp.ok) throw new RequestError(resp.status);

  const result = await resp.json();
  if (!Array.isArray(result.effects)) throw Error('Shoggoth API returned invalid effects.');
  return result.effects;
}

function identity(interaction: RepliableInteraction) {
  return {
    requestId: interaction.id,
    user: interaction.user.id,
    guild: interaction.guildId,
    channel: interaction.channelId,
    manager: interaction.memberPermissions?.has('ManageGuild') ?? false,
  };
}

export function interactionBody(interaction: RepliableInteraction, kind: ShoggothRequest['kind']): ShoggothRequest {
  return { ...identity(interaction), kind };
}

function messagePayload(payload: any) {
  const { flags, ephemeral, withResponse, ...body } =
    typeof payload === 'string' ? { content: payload } : payload;
  const bits = flags === undefined ? undefined : MessageFlagsBitField.resolve(flags);
  return { body, bits, ephemeral };
}

async function moveBoard(client: Client, interaction: RepliableInteraction, effect: Extract<ShoggothEffect, { kind: 'replaceBoard' }>) {
  if (effect.channel !== interaction.channelId || !('message' in interaction)
      || interaction.message?.id !== effect.message) return;

  const channel = await client.channels.fetch(effect.channel).catch(() => null);
  if (!channel?.isTextBased() || !('guildId' in channel)
      || channel.guildId !== interaction.guildId || !('send' in channel)) return;
  const old = await channel.messages.fetch(effect.message).catch(() => null);
  if (!old || old.author.id !== client.user?.id || old.flags.has(MessageFlags.Ephemeral)) return;

  const latest = await channel.messages.fetch({ limit: 1, cache: false }).catch(() => null);
  const lastMessage = latest?.first();
  if (!lastMessage || BigInt(lastMessage.id) <= BigInt(old.id)) return;

  const { body, bits, ephemeral } = messagePayload(effect.payload);
  if (ephemeral || ((bits ?? 0) & MessageFlags.Ephemeral)) return;
  const message = await channel.send({
    ...body,
    allowedMentions: { parse: [] },
    flags: MessageFlags.SuppressNotifications,
  });

  const binding: ShoggothRequest = {
    ...identity(interaction),
    kind: 'bind',
    requestId: message.id,
    message: message.id,
    previousMessage: old.id,
    revision: effect.revision,
    placeholder: effect.placeholder,
  };

  const bound = await request(binding).catch(async (error) => {
    // A rejection leaves the original board active. A lost response may
    // already have committed the binding, so retry with the same request ID.
    if (error instanceof RequestError && [400, 409].includes(error.status)) {
      await message.delete().catch(() => null);
      return null;
    }
    return request(binding).catch(() => {
      console.warn('Could not confirm Shoggoth board binding; leaving both messages in place.');
      return null;
    });
  });
  if (bound === null) return;

  await old.delete().catch(async () => {
    await old.edit({ components: [] }).catch(() => null);
  });
}

export async function applyEffects(
  client: Client,
  interaction: RepliableInteraction,
  effects: ShoggothEffect[],
  deferredUpdate = false,
) {
  let originalDone = interaction.replied;
  for (const effect of effects) {
    if (effect.kind === 'commandManifest') continue;
    const { body, bits, ephemeral } = messagePayload(effect.payload);

    switch (effect.kind) {
      case 'modal':
        if ('showModal' in interaction && !interaction.deferred && !interaction.replied)
          await interaction.showModal(effect.payload);
        break;
      case 'refresh': {
        const channel = await client.channels.fetch(effect.channel).catch(() => null);
        if (!channel?.isTextBased() || !('guildId' in channel) || channel.guildId !== interaction.guildId) continue;
        const message = await channel.messages.fetch(effect.message).catch(() => null);
        if (message?.author.id === client.user?.id)
          await message.edit(body).catch(() => console.warn('Failed to edit Shoggoth message.'));
        break;
      }
      case 'update': {
        try {
          if (interaction.deferred || interaction.replied) await interaction.editReply(body);
          else if ('update' in interaction) await interaction.update(body);
        } catch {
          console.warn('Failed to update Shoggoth interaction.');
        }
        break;
      }
      case 'reply': {
        const privateReply = bits !== undefined ? Boolean(bits & MessageFlags.Ephemeral)
          : ephemeral ?? !effect.placeholder;
        const outgoing = {
          ...body,
          flags: ((bits ?? 0) & ~MessageFlags.Ephemeral) | (privateReply ? MessageFlags.Ephemeral : 0),
        };
        let message;
        if (interaction.deferred && !deferredUpdate && !originalDone) {
          if (interaction.ephemeral === privateReply) {
            message = await interaction.editReply(body);
            originalDone = true;
          } else {
            await interaction.editReply({ content: 'Shoggoth response ready.', allowedMentions: { parse: [] } });
            originalDone = true;
            message = await interaction.followUp(outgoing);
            await interaction.deleteReply().catch(() => null);
          }
        } else if (interaction.deferred || interaction.replied || originalDone) {
          message = await interaction.followUp(outgoing);
        } else {
          await interaction.reply(outgoing);
          originalDone = true;
          message = await interaction.fetchReply();
        }

        if (effect.placeholder && !message.flags.has(MessageFlags.Ephemeral)) {
          await request({
            ...identity(interaction),
            kind: 'bind',
            requestId: message.id,
            message: message.id,
            placeholder: effect.placeholder,
          }).catch(() => console.warn('Failed to bind Shoggoth board.'));
        }
        break;
      }
      case 'replaceBoard':
        await moveBoard(client, interaction, effect)
          .catch(() => console.warn('Failed to move Shoggoth board; original board retained.'));
        break;
    }
  }
}

export async function failed(interaction: RepliableInteraction, deferredUpdate = false) {
  const payload: InteractionReplyOptions = { content: 'Failed to request Shoggoth API', flags: [MessageFlags.Ephemeral] };
  if (!interaction.deferred && !interaction.replied) await interaction.reply(payload).catch(() => null);
  else if (!deferredUpdate && interaction.deferred && !interaction.replied && interaction.ephemeral)
    await interaction.editReply({ content: payload.content }).catch(() => null);
  else await interaction.followUp(payload).catch(() => null);
}
