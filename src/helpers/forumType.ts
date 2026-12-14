import type { Channel, ForumChannel, PublicThreadChannel } from "discord.js";

export default function (
  channel: Channel,
): channel is PublicThreadChannel & { parent: ForumChannel } {
  return (
    channel !== null &&
    channel.isThread() &&
    channel.parent !== null &&
    channel.parent.isThreadOnly()
  );
}
