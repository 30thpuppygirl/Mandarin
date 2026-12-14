import { type Interaction } from "discord.js";
import type { Mandarin } from "../../types.js";

export default async function (client: Mandarin, interaction: Interaction) {
  if (!interaction.isAutocomplete()) {
    return;
  }
  if (!interaction.guild) {
    return;
  } else if (!interaction.inCachedGuild()) {
    void interaction.guild.fetch();
    return;
  }

  const focused = interaction.options.getFocused(true);

  switch (focused.name) {
    case "badge": {
      const badges = await client.models.badges
        .findAll({
          where: {
            guild: interaction.guild.id,
          },
        })
        .catch((err) => {
          console.error("Failed to fetch badges for autocomplete", err);
          return [];
        });

      await interaction.respond(
        badges
          .filter(
            (badge) =>
              badge.badgeId === focused.value ||
              badge.name.includes(focused.value),
          )
          .map((badge) => ({ name: badge.name, value: badge.badgeId }))
          .slice(0, 25),
      );
      return;
    }
  }
}
