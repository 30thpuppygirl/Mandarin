import { ChannelType, GuildForumTag } from "discord.js";
import { CommandRunArgs } from "../../types.js";
import uniqueArray from "../../helpers/uniqueArray.js";

export default async ({ interaction }: CommandRunArgs) => {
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

  if (!interaction.member.permissionsIn(character).has("ManageThreads")) {
    return interaction.editReply({
      content: "Only assistants may manage character approvals",
    });
  }

  type MaybeTag = GuildForumTag | undefined;
  let approved: MaybeTag, ticket: MaybeTag, rejected: MaybeTag;
  character.parent.availableTags.forEach((tag) => {
    if (tag.name.match(/reject/i)) rejected = tag;
    if (tag.name.match(/approved/i)) approved = tag;
    if (tag.name.match(/ticket/i)) {
      if ([/missing/i, /no/i, /lack/i].some((r) => r.test(tag.name))) return;
      ticket = tag;
    }
  });
  if (!rejected) {
    return interaction.editReply({
      content: "I couldn't identify the rejected tag",
    });
  }

  const hard = interaction.options.getBoolean("hard") || false;
  const tags = [
    hard ? rejected.id : undefined,
    ...character.appliedTags.filter(
      (t) => ![approved?.id, ticket?.id].includes(t),
    ),
  ].filter((t): t is string => !!t);

  await character.setAppliedTags(
    uniqueArray(tags),
    `Rejected by ${interaction.user.username} (${interaction.user.id})`,
  );
  if (!character.sendable) {
    return interaction.editReply({
      content: "Rejected successfully",
    });
  }

  const content = [
    `<:red:1463381995596812389> | *${hard ? "Rejected. " : ""}${interaction.options.getString("reason", true)}*`,
    `-# cc; <@${character.ownerId}>${hard ? " -- You may **NOT** use this character until the rejection is cleared" : ""}`,
  ];
  character.send({
    content: content.join("\n"),
  });
  return interaction.editReply({
    content: "Rejected successfully",
  });
};
