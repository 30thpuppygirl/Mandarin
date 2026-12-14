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

  if (!interaction.memberPermissions.has("ManageRoles")) {
    return interaction.editReply({
      content: "You don't have permission to do that",
    });
  }

  const name = interaction.options.getString("name", true);
  const description = interaction.options.getString("description", true);

  const existingBadge = await client.models.badges
    .findOne({
      where: {
        name,
        guild: interaction.guildId,
      },
    })
    .catch((err) => console.error("Failed to check for existing badge", err));

  if (existingBadge) {
    existingBadge.description = description;
    try {
      existingBadge.save();
      interaction.editReply("Successfully updated badge!");
    } catch (err) {
      console.error("Failed to update badge", err);
      interaction.editReply("Failed to update badge. Try again later");
    }
    return;
  }

  const badge = await client.models.badges
    .create({
      name,
      description,
      owner: interaction.user.id,
      guild: interaction.guildId,
    })
    .catch((err) => console.error("Failed to create badge", err));

  return interaction.editReply({
    content: badge
      ? "Successfully created badge"
      : "Failed to create badge. Try again later",
  });
};
