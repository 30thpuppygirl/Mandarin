import type { Client, Interaction } from 'discord.js';
import { request, interactionBody, applyEffects, failed } from '../../helpers/shoggoth.js';

export default async (client: Client, interaction: Interaction): Promise<void> => {
  if (!interaction.isButton() && !interaction.isStringSelectMenu()) return;
  if (!interaction.guild || !interaction.customId.startsWith('shoggoth-')) return;

  const body = interactionBody(interaction, interaction.isButton() ? 'button' : 'stringSelect');
  body.message = interaction.message.id;
  body.customId = interaction.customId;
  body.moveBoard = true;
  if (interaction.isStringSelectMenu()) {
    body.values = interaction.values;
    body.fields = interaction.values.map((value) => ({
      id: value,
      bot: value.startsWith('bot:'),
    }));
  }

  const opensModal = interaction.isButton() && interaction.customId.includes(':raise:');
  try {
    if (!opensModal && !interaction.deferred && !interaction.replied) await interaction.deferUpdate();
    const effects = await request(body, opensModal ? 2200 : 8000);
    if (opensModal && !effects.some(effect => effect.kind === 'modal')
        && !interaction.deferred && !interaction.replied) await interaction.deferUpdate();
    await applyEffects(client, interaction, effects, interaction.deferred);
  } catch {
    await failed(interaction, interaction.deferred);
  }
};
