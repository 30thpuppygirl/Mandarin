import {
  ChannelType,
  InteractionContextType,
  SlashCommandBuilder,
} from "discord.js";

export default new SlashCommandBuilder()
  .setName("character")
  .setDescription("Public character management commands")
  .addSubcommand((command) =>
    command
      .setName("list")
      .setDescription("Lists a member's characters")
      .addUserOption((input) =>
        input
          .setName("member")
          .setDescription("Member to fetch characters for")
          .setRequired(false),
      )
      .addStringOption((input) =>
        input
          .setName("status")
          .setDescription("Only show characters with this status")
          .setRequired(false)
          .setChoices(
            { name: "Active", value: "Active" },
            { name: "Pending", value: "Pending" },
            { name: "Rejected", value: "Rejected" },
            { name: "Dead", value: "Dead" },
          ),
      )
      .addStringOption((input) =>
        input
          .setName("name")
          .setDescription("Filter by name, case insensitive")
          .setRequired(false),
      ),
  )
  .addSubcommand((command) =>
    command
      .setName("retirement")
      .setDescription(
        "Manages a character's retirement (Only assistants can unretire)",
      )
      .addChannelOption((input) =>
        input
          .setName("character")
          .setDescription("Character to manage retirement for")
          .addChannelTypes(ChannelType.PublicThread),
      ),
  )
  .setContexts(InteractionContextType.Guild);
