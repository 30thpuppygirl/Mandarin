import { ChannelType, GuildForumTag } from "discord.js";
import get_characters from "../../scripts/get_characters.js";
import { CommandRunArgs } from "../../types.js";
import uniqueArray from "../../helpers/uniqueArray.js";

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

  if (!interaction.member.permissionsIn(character).has("ManageThreads")) {
    return interaction.editReply({
      content: "Only assistants may manage character approvals",
    });
  }

  type MaybeTag = GuildForumTag | undefined;
  let approved: MaybeTag, ticket: MaybeTag, rejected: MaybeTag, perma: MaybeTag;
  character.parent.availableTags.forEach((tag) => {
    if (tag.name.match(/reject/i)) rejected = tag;
    if (tag.name.match(/approved/i)) approved = tag;
    if (tag.name.match(/perma/i)) perma = tag;
    if (tag.name.match(/ticket/i)) {
      if ([/missing/i, /no/i, /lack/i].some((r) => r.test(tag.name))) return;
      ticket = tag;
    }
  });
  if (!approved) {
    return interaction.editReply({
      content: "I couldn't identify the approved tag",
    });
  }

  // Perma'd prior to ticket issuance nulls ticket
  if (perma && character.appliedTags.find((tagId) => perma?.id === tagId)) {
    ticket = undefined;
  }

  const tags = [
    ticket?.id,
    approved?.id,
    ...character.appliedTags.filter(
      (t) => ![approved?.id, ticket?.id, rejected?.id].includes(t),
    ),
  ].filter((t) => t !== undefined);

  await character.setAppliedTags(
    uniqueArray(tags),
    `Approved by ${interaction.user.username} (${interaction.user.id})`,
  );
  if (!character.sendable) {
    return interaction.editReply({
      content: "Approved successfully",
    });
  }

  const activeCharacters = await get_characters({
    client,
    memberId: character.ownerId,
  })
    .then((groups) => groups.flat())
    .then(
      (characters) => characters.filter((c) => c.name.includes("*")).length,
    );

  const lines = [
    `<:green:1463381713534324840> | *${ticket ? "Ticket" : "Approval"} issued by ${interaction.user.toString()}*`,
  ];
  if (!ticket) {
    lines.push(
      "-# This does not change the perma'd status, it merely notes this character followed our rules",
    );
  }
  if (activeCharacters >= 3) {
    lines.push(
      "<a:flashing_doubleyellow:1463381818433867938> | *You are at the character limit. Please beware when making new characters.*",
    );
  }

  character.send({
    content: lines.join("\n"),
  });
  return interaction.editReply({
    content: "Approved successfully",
  });
};
