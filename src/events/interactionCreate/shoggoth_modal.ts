import { MessageFlags } from 'discord.js';
import type { Client, Interaction } from 'discord.js';
import { request, interactionBody, applyEffects, failed } from '../../helpers/shoggoth.js';

export default async (client: Client, interaction: Interaction): Promise<void> => {
  if (!interaction.isModalSubmit()) return;
  if (!interaction.guild || !interaction.customId.startsWith('shoggoth-')) return;

  const body = interactionBody(interaction, 'modal');
  body.customId = interaction.customId;
  body.message = interaction.message?.id;
  body.amount = interaction.fields.getTextInputValue('amount');
  body.moveBoard = interaction.isFromMessage();

  const fromMessage = interaction.isFromMessage();
  try {
    if (!interaction.deferred && !interaction.replied) {
      if (fromMessage) await interaction.deferUpdate();
      else await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    }
    await applyEffects(client, interaction, await request(body), fromMessage);
  } catch {
    await failed(interaction, fromMessage);
  }
};
