import { Temporal } from "@js-temporal/polyfill";
import { ChannelType } from "discord.js";
import uniqueArray from "../../helpers/uniqueArray.js";
import get_last_retirement from "../../scripts/get_last_retirement.js";
import { CommandRunArgs } from "../../types.js";

export default async ({ client, interaction }: CommandRunArgs) => {
  if (!interaction.guild) {
    return interaction.editReply({
      content: "This command can only be used in a server",
    });
  } else if (!interaction.inCachedGuild()) {
    await interaction.guild.fetch();
    return interaction.editReply({
      content: "Server data was not cached, please try again",
    });
  }

  const character =
    interaction.options.getChannel("character") || interaction.channel;
  if (!character || !character.isThread()) {
    return interaction.editReply({
      content: "Character must be a thread channel",
    });
  }

  if (!character.parent || character.parent.type !== ChannelType.GuildForum) {
    return interaction.editReply({
      content: "Thread must belong to a forum channel",
    });
  }
  if (!character.manageable) {
    return interaction.editReply({
      content: "I cannot manage that character",
    });
  }

  const isAssistant = interaction.member
    .permissionsIn(character)
    .has("ManageThreads");
  const isOwner = character.ownerId === interaction.user.id;
  if (!isOwner && !isAssistant) {
    return interaction.editReply({
      content: "Only assistants may manage other characters' retirements",
    });
  }

  // Levy retirement cooldown if retiring their own character
  if (isOwner) {
    const lastRetirement = await get_last_retirement({
      client,
      userId: character.ownerId,
    }).then((retirement) =>
      retirement
        ? Temporal.Instant.fromEpochMilliseconds(
            retirement.lastRetirement.getTime(),
          )
        : null,
    );

    const daysLeft =
      lastRetirement &&
      30 - lastRetirement.until(Temporal.Now.instant()).total("days");
    if (daysLeft && daysLeft > 0) {
      return interaction.editReply({
        content: `Wait ${Math.floor(daysLeft)} days before retiring another character (30d cooldown)`,
      });
    }

    await client.models.retirements.findOrCreate({
      where: {
        guildId: character.guildId,
        userId: character.ownerId,
      },
      defaults: {
        guildId: character.guildId,
        userId: character.ownerId,
        lastRetirement: new Date(),
      },
    });
  }

  const retiredTag = character.parent.availableTags.find((tag) =>
    tag.name.match(/retire/i),
  );
  if (!retiredTag) {
    return interaction.editReply({
      content: "The character's forum channel does not support retirement",
    });
  }

  // Save prior to edits to prevent race conditions
  const isRetired = character.appliedTags.includes(retiredTag.id);
  if (character.appliedTags.includes(retiredTag.id) && isAssistant) {
    character.setAppliedTags(
      uniqueArray(character.appliedTags.filter((t) => t !== retiredTag.id)),
      `Retirement removal by ${interaction.user.username} (${interaction.user.id})`,
    );
  } else {
    character.setAppliedTags(
      uniqueArray([retiredTag.id, ...character.appliedTags].slice(0, 4)),
      `Retirement request by ${interaction.user.username} (${interaction.user.id})`,
    );
  }

  interaction.editReply({
    content: `Character ${!isRetired ? "retired" : "restored"} successfully`,
  });
  if (character.sendable) {
    character.send({
      content: `Character ${!isRetired ? "retired" : "restored"} by ${interaction.user.toString()}`,
    });
  }
};
