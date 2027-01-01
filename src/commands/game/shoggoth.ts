import { MessageFlags } from 'discord.js';
import { request, interactionBody, applyEffects, failed } from '../../helpers/shoggoth.js';
import type { CommandRunArgs } from '../../types.js';

export default async function ({ client, interaction }: CommandRunArgs) {
  if (!interaction.guild) return;

  const sub = interaction.options.getSubcommand(true);
  if (!interaction.deferred && !interaction.replied) {
    const ephemeral = ['rules', 'status', 'list', 'edit', 'end', 'bank'].includes(sub);
    await interaction.deferReply({ flags: ephemeral ? MessageFlags.Ephemeral : undefined });
  }

  const body = interactionBody(interaction, 'command');
  body.sub = sub;
  body.options = {};
  for (const option of interaction.options.data.flatMap(
    (opt) => opt.options?.flatMap((subOpt) => subOpt.options ?? [subOpt]) ?? [opt],
  )) {
    if (option.user) {
      body.options[option.name] = { id: option.user.id, bot: option.user.bot };
    } else if (option.value !== undefined) {
      body.options[option.name] = option.value;
    }
  }

  try {
    await applyEffects(client, interaction, await request(body));
  } catch {
    await failed(interaction);
  }
}
