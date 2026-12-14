import { MessageFlags } from "discord.js";
import { request, ShoggothRequest } from "../../helpers/shoggoth.js";
import { CommandRunArgs } from "../../types.js";

export default async function ({ client, interaction }: CommandRunArgs) {
  if (!interaction.guild) {
    return;
  }
  if (!interaction.deferred) {
    const ephemeral = ["rules", "status", "list", "edit", "end"].includes(
      interaction.options.getSubcommand(true),
    );
    await interaction.deferReply({
      flags: ephemeral ? [MessageFlags.Ephemeral] : undefined,
    });
  }

  const body = {
    kind: "command",
    requestId: interaction.id,
    user: interaction.user.id,
    guild: interaction.guildId,
    channel: interaction.channelId,
    sub: interaction.options.getSubcommand(true),
  } as ShoggothRequest;

  body.options = {};
  for (const option of interaction.options.data.flatMap(
    (opt) =>
      opt.options?.flatMap((subOpt) => subOpt.options ?? [subOpt]) ?? [opt],
  )) {
    if (option.user) {
      body.options[option.name] = { id: option.user.id, bot: option.user.bot };
    } else if (option.value !== undefined) {
      body.options[option.name] = String(option.value);
    }
  }

  const effects = await request(body).catch((err) =>
    console.error("Error occurred while sending request to Shoggoth:", err),
  );

  if (!effects) {
    await interaction.editReply({
      content: "Failed to request Shoggoth API",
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
        await interaction.followUp({
          ...body,
          flags: flags ?? [MessageFlags.Ephemeral],
        });
        break;
      }
    }
  }
}
