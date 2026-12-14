import {
  ChannelType,
  PermissionsBitField,
  SlashCommandBuilder,
} from "discord.js";

export default new SlashCommandBuilder()
  .setName("debug")
  .setDescription("Developer utilities")
  .setDefaultMemberPermissions(PermissionsBitField.Flags.ManageRoles)
  .addSubcommandGroup((group) =>
    group
      .setName("events")
      .setDescription("Manual triggering of client events")
      .addSubcommand((command) =>
        command
          .setName("guild_member_remove")
          .setDescription("Triggers guildMemberRemove on the selected member")
          .addUserOption((user) =>
            user
              .setName("member")
              .setDescription("Member to trigger the event on")
              .setRequired(true),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("thread_create")
          .setDescription("Triggers threadCreate on the selected thread")
          .addChannelOption((channel) =>
            channel
              .setName("thread")
              .setDescription("Thread to trigger create on")
              .addChannelTypes(
                ChannelType.PublicThread,
                ChannelType.PrivateThread,
              )
              .setRequired(true),
          ),
      ),
  )
  .addSubcommandGroup(
    (group) =>
      group
        .setName("threads")
        .setDescription("Commands regarding forum channels and their threads")
        .addSubcommand((command) =>
          command
            .setName("load")
            .setDescription("Pairs all user IDs to their thread IDs")
            .addChannelOption((channel) =>
              channel
                .setName("channel")
                .setDescription("Channel to load threads from")
                .addChannelTypes(ChannelType.GuildForum)
                .setRequired(true),
            )
            .addUserOption((user) =>
              user
                .setName("user")
                .setDescription("User to specifically link")
                .setRequired(false),
            ),
        )
        .addSubcommand((command) =>
          command
            .setName("add")
            .setDescription("Adds a specific thread to the database")
            .addChannelOption((channel) =>
              channel
                .setName("thread")
                .setDescription("Thread to add to the database")
                .addChannelTypes(ChannelType.PublicThread)
                .setRequired(true),
            ),
        )
        .addSubcommand((command) =>
          command
            .setName("remove")
            .setDescription("Removes a specific thread from the database")
            .addChannelOption((channel) =>
              channel
                .setName("thread")
                .setDescription("Thread to remove from the database")
                .addChannelTypes(ChannelType.PublicThread)
                .setRequired(true),
            ),
        ),
    // TODO: Add user resetting
    // .addSubcommand((command) =>
    //   command
    //     .setName("reset_user")
    //     .setDescription("Resets a user's linkings, will need rescan")
    //     .addUserOption((user) =>
    //       user
    //         .setName("user")
    //         .setDescription("User to reset threads for")
    //         .setRequired(true),
    //     ),
    // ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName("message")
      .setDescription("Commands regarding messages")
      .addSubcommand((command) =>
        command
          .setName("perma")
          .setDescription("Triggers the perma workflow on a message")
          .addStringOption((string) =>
            string
              .setName("message")
              .setDescription("ID of the message to perma")
              .setRequired(true),
          )
          .addChannelOption((channel) =>
            channel
              .setName("channel")
              .setDescription("Channel the message is in")
              .addChannelTypes(ChannelType.GuildText),
          ),
      ),
  );
