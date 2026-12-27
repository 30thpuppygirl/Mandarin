import type { Interaction } from 'discord.js';
import uniqueArray from '../../helpers/uniqueArray.js';
import type { Mandarin } from '../../types.js';

export default async function (client: Mandarin, interaction: Interaction) {
  if (!interaction.isButton()) {
    return;
  }

  if (!interaction.customId.startsWith('perma:ticket_')) {
    return;
  }
  if (!interaction.channel?.isThread()) {
    return;
  }
  if (!interaction.channel.parent?.isThreadOnly()) {
    return;
  }
  if (!interaction.channel.manageable) {
    return;
  }

  try {
    await interaction.deferUpdate();
  } catch {
    return;
  }

  if (interaction.user.id !== interaction.channel.ownerId) {
    interaction.followUp({
      content: 'That is not your decision to make',
      flags: ['Ephemeral'],
    });
    return;
  }

  const tags = interaction.channel.parent.availableTags;
  const specialTags = {
    'Ticket Available': tags.find((tag) => tag.name === 'Ticket Available')?.id,
    'No Ticket': tags.find((tag) => tag.name === 'No Ticket')?.id,
    "Perma'd": tags.find((tag) => tag.name === "Perma'd")?.id,
    Retired: tags.find((tag) => tag.name === 'Retired')?.id,
  } as Record<string, string>;
  const otherTags = [
    ...interaction.channel.appliedTags.filter((tag) =>
      Object.values(specialTags).every((t) => t !== tag)
    ),
  ];

  if (interaction.channel.appliedTags.includes(specialTags['Retired'])) {
    interaction.message.delete().catch(() => null);
    return;
  } else if (
    interaction.channel.appliedTags.some(
      (t) => t === specialTags['No Ticket'] || t === specialTags["Perma'd"]
    )
  ) {
    await interaction.channel.setAppliedTags(
      uniqueArray([specialTags["Perma'd"], ...otherTags]),
      "Forcefully perma'd due to error"
    );
    return;
  }

  if (interaction.customId === 'perma:ticket_no') {
    await interaction.channel.setAppliedTags(
      uniqueArray([specialTags["Perma'd"], ...otherTags]),
      'Author voluntarily elected to forgo a ticket'
    );
    const message = interaction.message.content
      .replace('<a:flashing_yellow:1463381971051745576>', '<:red:1463381995596812389>')
      .replace(
        /entry, (.+)/s,
        `entry, ${interaction.channel.toString()} decided a ticket wasn't worth using.*`
      );
    await interaction.editReply({
      content: message,
      components: [interaction.message.components[0]],
    });
  } else {
    await interaction.channel.setAppliedTags(
      uniqueArray([specialTags['No Ticket'], ...otherTags]),
      'Author used ticket to avoid perma'
    );
    const message = interaction.message.content
      .replace('<a:flashing_yellow:1463381971051745576>', '<:yellow:1463381940978716693>')
      .replace(
        /entry, (.+)/s,
        `entry, ${interaction.channel.toString()} used a ticket. ${client.user?.toString()} warned ${interaction.user.toString()},* "Last chance..."`
      );
    await interaction.editReply({
      content: message,
      components: [interaction.message.components[0]],
    });
  }
}
