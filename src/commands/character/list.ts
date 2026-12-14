import { EmbedBuilder, EmbedField, GuildMember } from "discord.js";
import get_characters from "../../scripts/get_characters.js";
import { CommandRunArgs } from "../../types.js";

export default async ({ client, interaction }: CommandRunArgs) => {
  const member = (interaction.options.getMember("member") ||
    interaction.member) as GuildMember | null;
  if (!member) {
    return interaction.editReply({
      content: "I don't know whose characters to list..?",
    });
  }
  if (
    !interaction.member ||
    typeof interaction.member.permissions === "string"
  ) {
    return interaction.editReply({
      content: "How did you do this?",
    });
  }

  /*if (
    !interaction.member.permissions.has("ManageRoles") &&
    interaction.user.id !== member.user.id
  ) {
    const bits = member.permissions.bitfield.toString();
    return interaction.editReply({
      content: `Only Assistants may use this commands against others\n-# MN:${bits}`,
    });
  }*/

  const status = interaction.options.getString("status");
  const name = interaction.options.getString("name");
  const filter = (character: EmbedField): boolean => {
    if (name && !character.name.toLowerCase().includes(name.toLowerCase())) {
      return false;
    }
    if (status) {
      switch (status) {
        case "Active": {
          return character.name.endsWith("*");
        }
        case "Pending": {
          return character.value.includes("Pending");
        }
        case "Rejected": {
          return character.value.includes("Rejected");
        }
        case "Dead": {
          return (
            character.value.includes("Perma'd") ||
            character.value.includes("Retired")
          );
        }
        default: {
          return true;
        }
      }
    }
    return true;
  };

  const characterEmbeds = await get_characters({
    client,
    memberId: member.user.id,
  })
    .then((groups) => groups.map((group) => group.filter(filter)))
    .then((groups) =>
      groups.map((group, i, arr) =>
        new EmbedBuilder()
          .setFields(group)
          .setFooter({ text: `Page ${i + 1}/${arr.length}` }),
      ),
    );

  return interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle(`Character List`)
        .setDescription(
          `All characters from ${member.toString()} (${member.user.username})`,
        )
        .setFooter({
          text: "* = Active character",
        })
        .setTimestamp(),
      ...characterEmbeds,
    ],
  });
};
