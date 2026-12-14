// The generative AI edit can be found within src/scrapped/easter_egg.ts_disabled
// It won't return.
//
// TODO: Remove this in ~Dec 2026

import type { Client, Message } from "discord.js";

export default async function (client: Client, message: Message) {
  if (!message.channel.isSendable()) {
    return;
  }
  if (message.partial) {
    await message.fetch();
  }
  if (message.author.bot) {
    return;
  }

  // Are we mentioned directly or said by name?
  if (
    !message.mentions.has(client.user!.id) &&
    !message.content.toLowerCase().includes("mandarin")
  ) {
    return;
  }
  // Is it a perma/temp?
  if (!message.content.match(/(?:perma|temp)/i)) {
    return;
  }
  if (!message.channel.isTextBased() || !message.inGuild()) {
    return;
  }

  const isAssistant = message.member
    ?.permissionsIn(message.channel)
    .has("ManageThreads");

  const text =
    message.author.id === "638180379215396875"
      ? `*The fox baps the former conductor,* "Turn me into Kallie first before you start asking me things."`
      : isAssistant
        ? `*She shakes her head and her ears twitch,* "You're an assistant.. but what you want me to do is not in my list of duties."`
        : `*The fox looks at ${message.author.toString()} and shakes her head,* "If you think you're going to get me to do that, you're mistaken. I serve the assistants, not you."`;

  try {
    await message.reply({
      content: text,
    });
  } catch {
    message.channel
      .send({
        content: text,
      })
      .catch(() => null);
  }
}
