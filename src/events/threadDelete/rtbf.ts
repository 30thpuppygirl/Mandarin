import type { ThreadChannel } from "discord.js";
import remove_threads from "../../scripts/remove_threads.js";
import type { Mandarin } from "../../types.js";

export default async function (client: Mandarin, channel: ThreadChannel) {
  if (!process.env.DISCORD_CHARACTER) {
    return;
  }
  if (!channel.parentId || channel.parentId !== process.env.DISCORD_CHARACTER) {
    return;
  }

  remove_threads({
    client,
    threadId: channel.id,
  });
}
