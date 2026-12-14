import { Message } from "discord.js";
import wiki_from_message from "../../scripts/wiki_from_message.js";
import { Mandarin } from "../../types.js";

export default async function (_: Mandarin, message: Message) {
  if (!message.guild) return;
  if (message.author.bot) return;
  if (!process.env.WIKI_URL || !process.env.WIKI_KEY) return;

  const wikiRegex = new RegExp(`(?:${process.env.WIKI_URL})/(.+)`);
  if (!message.content.startsWith(process.env.WIKI_URL)) {
    // No match at all
    if (!wikiRegex.test(message.content)) {
      return;
    }
    // Offer embedding by reacting - author can react to
    // indicate their acceptance
    // void message.react(":memo:").catch(() => null);
    return;
  }

  const wikiData = await wiki_from_message(message);
  if (!wikiData) {
    return;
  }

  void message
    .reply(wikiData)
    .catch((err) =>
      console.error("Failed to forward wiki content", message.url, err),
    );
}
