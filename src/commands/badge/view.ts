import { APIEmbed } from 'discord.js';
import arrayToFields from '../../scripts/arrayToFields.js';
import { CommandRunArgs } from '../../types.js';

export default async ({ client, interaction }: CommandRunArgs) => {
  if (!interaction.guild) {
    return interaction.editReply({
      content: 'This command can only be used in a server',
    });
  } else if (!interaction.inCachedGuild()) {
    await interaction.guild.fetch();
    return interaction.editReply({
      content: 'Server data was not cached, please try again',
    });
  }

  const badgeId = interaction.options.getString('badge', false);
  const user = interaction.options.getUser('member', false);

  if (badgeId) {
    const badge = await client.models.badges.findByPk(badgeId);
    if (!badge) {
      interaction.editReply({
        embeds: [
          {
            title: 'No Badge Found',
            description: `No badge with the ID \`${badgeId}\` was found. Use the autocomplete`,
            color: 0xff0000,
            timestamp: new Date().toISOString(),
          },
        ],
      });
      return;
    }

    const holders = await badge.getOwned_badges().catch((err) => {
      console.error('Failed to count badge owners', badgeId, err);
      return [];
    });
    const allOwners = await client.models.owned_badges.count().catch((err) => {
      console.error('Failed to count all badge owners', badgeId, err);
      // Provide a safe value for future math
      return holders.length;
    });

    const fields = [
      {
        name: `Badge Holders (${holders.length} Total)`,
        value:
          holders
            .slice(0, 10)
            .map((o) => `<@${o.userId}>`)
            .join(', ') || 'None',
        inline: true,
      },
      {
        name: 'Rarity',
        value: String(Number((holders.length / allOwners) * 100).toFixed(2)) + '%',
        inline: true,
      },
    ];
    return interaction.editReply({
      embeds: [
        {
          color: Math.random() * 0xfffff,
          title: badge.name,
          description: `By <@${badge.owner}>: ${badge.description || 'No description'}`,
          fields,
          footer: {
            text: "Rarity is the percent of users who own this badge out of all badge holders"
          },
          timestamp: new Date().toISOString(),
        },
      ],
    });
  } else if (user) {
    const member = interaction.options.getMember('member');
    const userBadges = await client.models.owned_badges
      .findAll({
        where: {
          userId: user.id,
          guild: interaction.guildId,
        },
        include: { model: client.models.badges, as: 'badge' },
      })
      .catch((err) => {
        console.error('Failed to fetch user badges', user.id, interaction.guildId, err);
        return [];
      });
    const fields = arrayToFields(userBadges, (b) => ({
      name: b.badge.name,
      value: `By <@${b.badge.owner}>: ${b.badge.description || 'No description'}`,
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
        console.error('Failed to fetch server badges', interaction.guildId, err);
        return [];
      });

    const fields = arrayToFields(serverBadges, (b) => ({
      name: b.name,
      value: `By <@${b.owner}>: ${b.description || 'No description'}`,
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
