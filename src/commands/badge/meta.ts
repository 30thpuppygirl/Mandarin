import { InteractionContextType, SlashCommandBuilder } from "discord.js";

export default new SlashCommandBuilder()
  .setName("badge")
  .setDescription("Manages member awards")
  .addSubcommand((command) =>
    command
      .setName("award")
      .setDescription("Award a badge to a member")
      .addUserOption((option) =>
        option
          .setName("member")
          .setDescription("Member to award the badge to")
          .setRequired(true),
      )
      .addStringOption((option) =>
        option
          .setName("badge")
          .setDescription("Badge to award")
          .setRequired(true)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName("create")
      .setDescription("Create a new badge")
      .addStringOption((option) =>
        option
          .setName("name")
          .setDescription("Name of the badge")
          .setRequired(true),
      )
      .addStringOption((option) =>
        option
          .setName("description")
          .setDescription("Description of the badge")
          .setRequired(true),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName("delete")
      .setDescription("Delete a badge")
      .addStringOption((option) =>
        option
          .setName("badge")
          .setDescription("Badge to delete")
          .setRequired(true)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName("unaward")
      .setDescription("Unaward a badge from a member")
      .addUserOption((option) =>
        option
          .setName("member")
          .setDescription("Member to unaward the badge from")
          .setRequired(true),
      )
      .addStringOption((option) =>
        option
          .setName("badge")
          .setDescription("Badge to unaward")
          .setRequired(true)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName("view")
      .setDescription("View a badge, user's badges, or all badges")
      .addUserOption((option) =>
        option
          .setName("member")
          .setDescription("Member to view the badges")
          .setRequired(false),
      )
      .addStringOption((option) =>
        option
          .setName("badge")
          .setDescription("Badge to view")
          .setRequired(false)
          .setAutocomplete(true),
      ),
  )
  .setContexts(InteractionContextType.Guild);
