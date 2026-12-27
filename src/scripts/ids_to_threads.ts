import { ChannelType, type Client, type ForumThreadChannel } from 'discord.js';

/**
 * Converts a list of channel IDs to forum thread channels
 */
export default async function (client: Client, ids: string[]): Promise<ForumThreadChannel[]> {
  const threads: ForumThreadChannel[] = [];
  for (const id of ids) {
    const channel = await client.channels.fetch(id).catch(() => null);

    if (!channel) {
      continue;
    }
    // Forum thread channels are considered "public" threads
    if (channel.type !== ChannelType.PublicThread) {
      continue;
    }
    if (channel.parent?.type !== ChannelType.GuildForum) {
      continue;
    }

    threads.push(channel);
  }
  return threads;
}
