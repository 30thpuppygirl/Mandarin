import type { ThreadChannel } from "discord.js";
import type { charactersCreationAttributes } from "../models/characters.js";
import type { Mandarin } from "../types.js";

interface Props {
  client: Mandarin;
  threads: ThreadChannel[];
  userId?: string;
  progress?: (
    threadsProcessed: number,
    threadsLeft: number,
    usersProcessed: number,
  ) => unknown;
}

export default async function (props: Props): Promise<void> {
  const users = new Set<string>();
  let processed = 0;

  for (const thread of props.threads) {
    if (props.userId && thread.ownerId !== props.userId) {
      continue;
    }

    users.add(thread.ownerId);

    const args = {
      threadId: thread.id,
      userId: thread.ownerId,
      channelId: thread.parentId,
      guildId: thread.guild.id,
    } as charactersCreationAttributes;
    await props.client.models.characters.findOrCreate({
      where: args,
      defaults: args,
    });

    if (props.progress) {
      processed++;
    }
  }

  if (props.progress) {
    props.progress(processed, props.threads.length, users.size);
  }

  return;
}
