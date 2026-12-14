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

  try {
    await badge.destroy();
    interaction.editReply({
      content: `Successfully deleted ${badge.name}`,
    });
  } catch (err) {
    console.error("Failed to delete badge", badge.badgeId, err);
    interaction.editReply({
      content: "Failed to delete the badge",
    });
  }
};
