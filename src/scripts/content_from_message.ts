import { Message as DiscordMsg } from "discord.js";
import { Message as OllamaMsg } from "ollama";
import type { Mandarin } from "../types.js";
import consent from "./consent.js";

// Converts a discord.js message into an ollama-readable content object
export default async function contentFromMessage(
  msg: DiscordMsg,
  client: Mandarin,
): Promise<OllamaMsg> {
  if (
    !consent({
      client,
      userId: msg.author.id,
      purpose: "generative-ai",
    })
  ) {
    // Return nothing if the user didn't consent
    return {
      role: "assistant",
      content: "",
    };
  }

  const value = {
    role: msg.author.id === client.user?.id ? "model" : "user",
    content: JSON.stringify({
      id: msg.id,
      content: msg.content,
      author: msg.author,
      member: msg.member,
      replyingTo: msg.reference?.messageId || null,
      createdAt: msg.createdAt.toISOString(),
      extraInfo: {
        memberRoles: msg.member?.roles.cache || [],
        mentionedRoles: Array.from(msg.mentions?.roles.values() || []),
        mentionedChannels: Array.from(msg.mentions?.channels.values() || []),
        mentionedUsers: Array.from(msg.mentions?.users.values() || []),
      },
    }),
    images: [] as string[],
  };

  if (msg.attachments.size === 0) {
    return value;
  }

  for (const attachment of msg.attachments.values()) {
    const promises = [];
    if (attachment.contentType?.startsWith("image/")) {
      promises.push(
        fetch(attachment.url)
          .then((res) => res.bytes())
          .then((buffer) =>
            value.images.push(Buffer.from(buffer).toString("base64")),
          )
          .catch((err) =>
            console.error(
              `Failed to load attachment for contentFromMessage(${msg.url})`,
              err,
            ),
          ),
      );
    }
    await Promise.allSettled(promises);
  }

  return value;
}
