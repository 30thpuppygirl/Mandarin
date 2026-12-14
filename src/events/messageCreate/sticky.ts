import { type Message } from "discord.js";
import type { Mandarin } from "../../types.js";

const mostRecentMsg = new Map<string, number>();

export default async function (client: Mandarin, message: Message<true>) {
  if (message.partial) {
    await message.fetch();
  }
  if (!message.inGuild()) {
    return;
  }
  if (message.author.bot) {
    return;
  }
  if (!message.channel.isTextBased()) {
    return;
  }

  // console.info(message.id, message.content, "-> caught!");

  // Check if this is truly the latest message
  // Some commands manually fire messageCreate
  const latestMessage = await message.channel.messages
    .fetch({ limit: 1 })
    .then((messages) => messages.first())
    .catch((err) =>
      console.error(
        "Failed to fetch latest message for sticky message check",
        message.channel.id,
        err,
      ),
    );
  if (!latestMessage || latestMessage.id !== message.id) {
    // console.info(message.id, "-> not the latest message");
    return;
  }
  const sticky = await client.models.sticky_messages.findByPk(
    message.channel.id,
  );
  if (!sticky) {
    // console.info(message.id, "-> no sticky!");
    return;
  }
  mostRecentMsg.set(message.channel.id, Date.now());
  // Temporary to determine why this is happening
  console.log(
    message.url,
    "has triggered a sticky message deployment",
    message.cleanContent.slice(0, 32),
  );

  // Try to get the last message
  const ourMessage = await message.channel.messages
    .fetch(sticky.data.lastMessage)
    .catch((err) => {
      console.error(
        "Failed to fetch our sticky message",
        message.channel.id,
        err,
      );
      return null;
    });

  if (ourMessage) {
    const current = mostRecentMsg.get(message.channel.id);
    await new Promise((r) => setTimeout(r, 90_000));
    if (current !== mostRecentMsg.get(message.channel.id)) {
      // console.info(message.id, "-> Another message got sent, abandoning");
      return; // Another message got sent, abandon this to avoid spamming the API
    }

    ourMessage
      .delete()
      .catch((err) =>
        console.error(
          "Failed to cleanup sticky message",
          message.channel.id,
          err,
        ),
      );
  }

  message.channel
    .send(sticky.data.content)
    .then((m) =>
      sticky.update({ data: { ...sticky.data, lastMessage: m.id } }),
    );
  mostRecentMsg.set(message.channel.id, Date.now());
  // console.info(message.id, "-> updated!");

  // Memory cleanup. After 120s, empty the cache
  setTimeout(() => {
    if (!mostRecentMsg.has(message.channel.id)) {
      return;
    }
    // cooldown.has() ensures .get() exists
    if (mostRecentMsg.get(message.channel.id)! - Date.now() < 120_000) {
      mostRecentMsg.delete(message.channel.id);
    }
  }, 120_000);
}
