import {
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  Message,
  MessageFlags,
  SeparatorSpacingSize,
} from "discord.js";
import wiki_from_message from "../../scripts/wiki_from_message.js";
import { Mandarin } from "../../types.js";

export function createWikiEmbedButton(everyoneUrl?: string) {
  const everyoneButton = everyoneUrl
    ? new ButtonBuilder()
        .setLabel("View summary")
        .setStyle(ButtonStyle.Link)
        .setURL(everyoneUrl)
    : new ButtonBuilder()
        .setLabel("Send to everyone")
        .setStyle(ButtonStyle.Secondary)
        .setCustomId("wiki-url-pls-embed:everyone");

  return new ContainerBuilder()
    .setAccentColor(Math.floor(Math.random() * 0xffffff))
    .addTextDisplayComponents((text) =>
      text.setContent(
        "## Wiki Content\nUse one of the buttons to access a snippet of the wiki here!",
      ),
    )
    .addSeparatorComponents((sep) =>
      sep.setSpacing(SeparatorSpacingSize.Large).setDivider(true),
    )
    .addActionRowComponents((row) =>
      row.addComponents(
        everyoneButton,
        new ButtonBuilder()
          .setLabel("Send to me")
          .setStyle(ButtonStyle.Primary)
          .setCustomId("wiki-url-pls-embed:ephemeral"),
      ),
    );
}

export default async function (_: Mandarin, message: Message) {
  if (!message.guild) return;
  if (message.author.bot) return;
  if (!process.env.WIKI_URL || !process.env.WIKI_KEY) return;

  const wikiRegex = new RegExp(`(${process.env.WIKI_URL}/[^\\s>)]+)`);
  if (!message.content.startsWith(process.env.WIKI_URL)) {
    // No match at all
    if (!wikiRegex.test(message.content)) {
      return;
    }

    // Offer embedding options
    await message.reply({
      components: [createWikiEmbedButton()],
      flags: [MessageFlags.IsComponentsV2],
    });
    return;
  }

  const wikiData = await wiki_from_message(message).catch((err) =>
    console.error("Failed to extract wiki data due to error", message.url, err),
  );
  if (!wikiData) {
    console.warn("Failed to extract wiki data from message", message.url);
    return;
  }

  await message
    .reply(wikiData)
    .catch((err) =>
      console.error("Failed to forward wiki content", message.url, err),
    );
}
