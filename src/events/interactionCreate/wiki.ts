import {
  Client,
  Interaction,
  MessageFlags,
  PermissionsBitField,
} from "discord.js";
import wiki_from_message from "../../scripts/wiki_from_message.js";
import { createWikiEmbedButton } from "../messageCreate/wiki.js";

export default async (_: Client, interaction: Interaction): Promise<void> => {
  if (!interaction.isButton()) return;
  if (!interaction.guild) return;

  if (!interaction.customId.startsWith("wiki-url-pls-embed")) return;

  await interaction.deferReply({
    flags: interaction.customId.includes("ephemeral")
      ? [MessageFlags.Ephemeral]
      : undefined,
  });

  const reference = await interaction.message
    .fetchReference()
    .catch((err) =>
      console.error(
        "Failed to fetch reference message",
        interaction.message.id,
        err,
      ),
    );
  if (!reference) {
    await interaction.editReply({
      content:
        "Orchard has been informed. I couldn't fetch the reference message",
    });
    return;
  }

  const member = await interaction.guild.members
    .fetch(interaction.user.id)
    .catch((err) =>
      console.error(
        "Failed to fetch member data for interaction",
        interaction.user.id,
        err,
      ),
    );
  if (!member) {
    await interaction.editReply({
      content: "Orchard has been informed. I couldn't fetch your member data",
    });
    return;
  }

  const canSendToEveryone =
    member.permissions.has(PermissionsBitField.Flags.ManageMessages) ||
    interaction.user.id === reference.author.id;
  if (
    interaction.customId.startsWith("wiki-url-pls-embed:everyone") &&
    !canSendToEveryone
  ) {
    await interaction.editReply({
      content: "Only assistants and the author can send for everyone",
    });
    return;
  }

  const wikiData = await wiki_from_message(reference);
  if (!wikiData) {
    await interaction.editReply({
      content: "Orchard has been informed. I couldn't extract the wiki content",
    });
    return;
  }

  const followUp = await interaction.followUp(wikiData);
  if (followUp.flags.has(MessageFlags.Ephemeral)) {
    return;
  }

  // If the follow-up was sent to everyone, don't let the
  // author send it more. Link to the posted summary!
  await interaction.message
    .edit({
      components: [createWikiEmbedButton(followUp.url)],
    })
    .catch((err) =>
      console.error(
        "Failed to disable button in interaction message",
        interaction.message.id,
        err,
      ),
    );
};
