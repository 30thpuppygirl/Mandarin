import { CommandRunArgs } from '../../types.js';

export default async (args: CommandRunArgs) => {
  try {
    await args.interaction.deferReply();
  } catch {
    return;
  }

  const subcommand = args.interaction.options.getSubcommandGroup(true);

  try {
    import(`./${subcommand}.js`).then((module) => module.default(args));
  } catch (e) {
    args.interaction.editReply({
      content: 'Something went wrong, developer informed!',
      embeds: [],
      components: [],
    });
    console.error(e);
  }
};
