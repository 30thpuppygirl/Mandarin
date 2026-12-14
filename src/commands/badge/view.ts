import { APIEmbed } from "discord.js";
import arrayToFields from "../../scripts/arrayToFields.js";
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

  const badgeId = interaction.options.getString("badge", false);
  const user = interaction.options.getUser("member", false);

  if (badgeId) {
    const badge = await client.models.badges.findByPk(badgeId);
    return interaction.editReply({
      embeds: [
        {
          color: badge ? Math.random() * 0xfffff : 0xff0000,
          title: badge?.name ?? "Badge not found",
          description: badge
            ? `By <@${badge.owner}>: ${badge.description || "No description"}`
            : "The badge you specified does not exist. Use the autocomplete",
        },
      ],
    });
  } else if (user) {
    const member = interaction.options.getMember("member");
    const userBadges = await client.models.owned_badges
      .findAll({
        where: {
          userId: user.id,
          guild: interaction.guildId,
        },
        include: { model: client.models.badges, as: "badge" },
      })
      .catch((err) => {
        console.error(
          "Failed to fetch user badges",
          user.id,
          interaction.guildId,
          err,
        );
        return [];
      });
    const fields = arrayToFields(userBadges, (b) => ({
      name: b.badge.name,
      value: `By <@${b.badge.owner}>: ${b.badge.description || "No description"}`,
      inline: true,
    }));

    return interaction.editReply({
      embeds: fields.map((f) => ({
        title: `${member?.nickname || user.globalName || user.username}'s Badges`,
        color: Math.random() * 0xfffff,
        fields: f,
      })) as APIEmbed[],
    });
  } else {
    const serverBadges = await client.models.badges
      .findAll({
        where: {
          guild: interaction.guildId,
        },
      })
      .catch((err) => {
        console.error(
          "Failed to fetch server badges",
          interaction.guildId,
          err,
        );
        return [];
      });

    const fields = arrayToFields(serverBadges, (b) => ({
      name: b.name,
      value: `By <@${b.owner}>: ${b.description || "No description"}`,
      inline: true,
    }));

    return interaction.editReply({
      embeds: fields.map((f) => ({
        title: `${interaction.guild.name}'s Badges`,
        color: Math.random() * 0xfffff,
        fields: f,
      })) as APIEmbed[],
    });
  }
};
