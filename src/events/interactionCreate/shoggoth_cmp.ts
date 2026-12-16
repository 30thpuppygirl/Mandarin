import { Client, Interaction, MessageFlags } from "discord.js";
import { request, ShoggothRequest } from "../../helpers/shoggoth.js";

export default async (
  client: Client,
  interaction: Interaction,
): Promise<void> => {
  if (!interaction.isButton() && !interaction.isStringSelectMenu()) return;
  if (!interaction.guild) return;

  if (!interaction.customId.startsWith("shoggoth-")) return;

  const body = {
    kind: interaction.isButton() ? "button" : "stringSelect",
    requestId: interaction.id,
    message: interaction.message?.id,
    user: interaction.user.id,
    guild: interaction.guildId,
    channel: interaction.channelId,
    customId: interaction.customId,
    manager: interaction.memberPermissions?.has("ManageGuild") ?? false,
    fields: interaction.isStringSelectMenu()
      ? interaction.values.map((value) => ({
          id: value,
          bot: value.startsWith("bot:"),
        }))
      : undefined,
  } as ShoggothRequest;

  const opensModal = interaction.customId.includes(":raise:");
  if (!opensModal && !interaction.deferred) {
    await interaction.deferUpdate();
  }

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

  if (opensModal) {
    await interaction.showModal(effects[0].payload);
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

        await message
          .edit(effect.payload)
          .catch((err) =>
            console.error("Failed to edit Shoggoth message", err),
          );
        break;
      }
      case "update": {
        await interaction
          .editReply(effect.payload)
          .catch((err) =>
            console.error("Failed to update Shoggoth interaction", err),
          );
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
          .catch((err) =>
            console.error("Failed to follow up Shoggoth interaction", err),
          );

        if (effect.placeholder) {
          await request({
            ...body,
            kind: "bind",
            requestId: interaction.id,
            message: interaction.message?.id,
            placeholder: effect.placeholder,
          }).catch((err) =>
            console.error("Failed to bind Shoggoth interaction", err),
          );
        }
        break;
      }
    }
  }
};
