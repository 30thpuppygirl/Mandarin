import { CommandRunArgs } from "../../types.js";

export default async (args: CommandRunArgs) => {
  try {
    await args.interaction.deferReply({
      // flags: ["Ephemeral"],
    });
  } catch {
    return;
  }

  const group = args.interaction.options.getSubcommandGroup();
  const subcommand = args.interaction.options.getSubcommand();
  const path = group ? `./${group}_${subcommand}.js` : `./${subcommand}.js`;

  try {
    import(path).then((module) => module.default(args));
  } catch (e) {
    args.interaction.editReply({
      content: "Something went wrong, developer informed!",
      embeds: [],
      components: [],
    });
    console.error(e);
  }
};
