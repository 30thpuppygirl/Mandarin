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

  const badge = await client.models.badges.findByPk(
    interaction.options.getString("badge", true),
  );
  if (!badge) {
    return interaction.editReply({
      content: "Couldn't find that badge. Please use the autocomplete",
    });
  }

  if (
    !interaction.memberPermissions.has("ManageRoles") &&
    interaction.user.id !== badge.owner
  ) {
    return interaction.editReply({
      content: "You don't have permission to do that",
    });
  }

  const member = interaction.options.getMember("member");
  if (!member) {
    return interaction.editReply({
      content: "Couldn't find that member. Are they in the server?",
    });
  }

  const args = {
    badgeId: badge.badgeId,
    userId: member.id,
    guild: interaction.guild.id,
  };
  const [ownedBadge, created] = await client.models.owned_badges
    .findOrCreate({
      where: args,
      defaults: args,
    })
    .catch((err) => {
      console.error(
        "Failed to findOrCreate an owned_badges",
        member.id,
        badge.badgeId,
        err,
      );
      return [null, false];
    });

  if (!ownedBadge) {
    return interaction.editReply({
      content: "Failed to query database. Try again later",
    });
  }

  return interaction.editReply({
    content: `${member.toString()} ${created ? "has been awarded" : "already had"} ${badge.name}`,
  });
};
