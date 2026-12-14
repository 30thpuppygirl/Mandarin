import {
  ApplicationIntegrationType,
  InteractionContextType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from "discord.js";

export default new SlashCommandBuilder()
  .setName("eval")
  .setDescription("Executes JavaScript as the bot - DANGEROUS AND RESTRICTED")
  .addBooleanOption((option) =>
    option
      .setName("ephemeral")
      .setDescription("Keep the results personal to you?")
      .setRequired(true),
  )
  .addStringOption((option) =>
    option.setName("js").setDescription("JavaScript to run").setRequired(true),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .setContexts(InteractionContextType.Guild)
  .setIntegrationTypes(ApplicationIntegrationType.GuildInstall);
