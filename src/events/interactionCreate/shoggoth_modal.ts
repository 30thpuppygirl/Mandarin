import { Client, Interaction, MessageFlags } from "discord.js";
import { request, ShoggothRequest } from "../../helpers/shoggoth.js";

export default async function (
  client: Client,
  interaction: Interaction,
): Promise<void> {
  if (!interaction.isModalSubmit()) return;
  if (!interaction.guild) return;

  if (!interaction.customId.startsWith("shoggoth-")) return;
  if (!interaction.deferred) {
    const ephemeral = interaction.customId.includes(":hand:");
    await interaction.deferReply({
      flags: ephemeral ? [MessageFlags.Ephemeral] : undefined,
    });
  }

  const body = {
    kind: "modal",
    requestId: interaction.id,
    message: interaction.message?.id,
    user: interaction.user.id,
    guild: interaction.guildId,
    channel: interaction.channelId,
    customId: interaction.customId,
    manager: interaction.memberPermissions?.has("ManageGuild") ?? false,
    amount: interaction.fields.getTextInputValue("amount"),
  } as ShoggothRequest;

  const effects = await request(body).catch((err) =>
    console.error("Failed to request Shoggoth API", err),
  );

  if (!effects) {
    await interaction.followUp({
      content: "Failed to request Shoggoth API",
      flags: [MessageFlags.Ephemeral],
    });
    return;
  }

  for (const effect of effects) {
    switch (effect.kind) {
      case "refresh": {
        const channel = await client.channels
          .fetch(effect.channel)
          .catch(() => null);
        if (!channel || !channel.isTextBased()) {
          continue;
        }

        const message = await channel.messages
          .fetch(effect.message)
          .catch(() => null);
        if (!message) {
          continue;
        }

        await message.edit(effect.payload).catch(() => null);
        break;
      }
      case "update": {
        await interaction.editReply(effect.payload).catch(() => null);
        break;
      }
      case "reply": {
        const { flags, ...body } =
          typeof effect.payload === "string"
            ? { content: effect.payload }
            : effect.payload;
        await interaction
          .followUp({
            ...body,
            flags: flags ?? [MessageFlags.Ephemeral],
          })
          .catch(() => null);
        break;
      }
    }
  }
}
