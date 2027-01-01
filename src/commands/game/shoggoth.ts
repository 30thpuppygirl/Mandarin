import { MessageFlags } from 'discord.js';
import { request, interactionBody, applyEffects, failed } from '../../helpers/shoggoth.js';
import { syncForwardCommands } from '../../helpers/shoggoth-forward.js';
import type { CommandRunArgs } from '../../types.js';

export default async function ({ client, interaction }: CommandRunArgs) {
  if (!interaction.guild) return;

  const sub = interaction.options.getSubcommand(true);
  if (!interaction.deferred && !interaction.replied) {
    const ephemeral = ['rules', 'status', 'list', 'edit', 'end', 'bank', 'sync'].includes(sub);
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
    const effects = await request(body);
    if (sub === 'sync' && effects.some((effect) => effect.kind === 'commandManifest')) {
      if (effects.length !== 1 || effects[0].kind !== 'commandManifest') throw Error('Invalid sync response.');
      const content = await syncForwardCommands(client, interaction, effects[0].payload);
      await applyEffects(client, interaction, [{ kind: 'reply', payload: { content, flags: MessageFlags.Ephemeral } }]);
      return;
    }
    await applyEffects(client, interaction, effects);
  } catch {
    if (sub === 'sync') {
      await applyEffects(client, interaction, [{ kind: 'reply', payload: { content: 'Could not confirm Shoggoth command sync. Check that Shoggoth is updated, then try again.', flags: MessageFlags.Ephemeral } }]).catch(() => null);
      return;
    }
    await failed(interaction);
  }
}
