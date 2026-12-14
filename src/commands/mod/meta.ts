import {
  ChannelType,
  InteractionContextType,
  PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";

export default new SlashCommandBuilder()
  .setName("mod")
  .setDescription("Moderation commands")
  .addSubcommandGroup((group) =>
    group
      .setName("character")
      .setDescription("Character management commands")
      .addSubcommand((command) =>
        command
          .setName("approve")
          .setDescription("Approves a character")
          .addChannelOption((input) =>
            input
              .setName("character")
              .setDescription("Character to approve")
              .addChannelTypes(ChannelType.PublicThread),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("reject")
          .setDescription("Rejects a character")
          .addStringOption((input) =>
            input
              .setName("reason")
              .setDescription("Reason for rejection")
              .setRequired(true),
          )
          .addChannelOption((input) =>
            input
              .setName("character")
              .setDescription("Character to reject")
              .addChannelTypes(ChannelType.PublicThread),
          )
          .addBooleanOption((option) =>
            option
              .setName("hard")
              .setDescription(
                "Does this prevent them from using this character?",
              ),
          ),
      ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName("sticky")
      .setDescription("Manages sticky messages")
      .addSubcommand((command) =>
        command
          .setName("modify")
          .setDescription("Modifies a sticky message")

          .addStringOption((option) =>
            option
              .setName("content")
              .setDescription(
                "Blank to view, 'delete' to remove, otherwise content to set",
              )
              .setRequired(false),
          )
          .addChannelOption((input) =>
            input
              .setName("channel")
              .setDescription("Channel to manage sticky message in")
              .addChannelTypes(
                ChannelType.GuildText,
                ChannelType.PublicThread,
                ChannelType.PrivateThread,
              )
              .setRequired(false),
          ),
      ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName("server")
      .setDescription("Server management")
      .addSubcommand((command) =>
        command
          .setName("incident")
          .setDescription("Create a moderation incident thread")
          .addUserOption((option) =>
            option
              .setName("member")
              .setDescription("Affected user regarding the incident")
              .setRequired(true),
          )
          .addStringOption((option) =>
            option
              .setName("reason")
              .setDescription("Incident description. Newlines supported")
              .setRequired(true),
          ),
      ),
  )
  .setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(
    PermissionsBitField.Flags.ManageThreads +
      PermissionsBitField.Flags.ManageMessages,
  );
