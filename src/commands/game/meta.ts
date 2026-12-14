import { SlashCommandBuilder } from "discord.js";

export default new SlashCommandBuilder()
  .setName("game")
  .setDescription("Dangerous, tailored games for the members")
  .addSubcommandGroup((group) =>
    group
      .setName("shoggoth")
      .setDescription("Dice games coded by Lat'ha")
      .addSubcommand((command) =>
        command
          .setName("rules")
          .setDescription("Show game rules")
          .addStringOption((option) =>
            option
              .setName("game")
              .setDescription("Choose a game")
              .setChoices(
                { name: "fight", value: "fight" },
                { name: "digestion", value: "digestion" },
                { name: "blackjack", value: "blackjack" },
                { name: "holdem", value: "holdem" },
              )
              .setRequired(true),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("resume")
          .setDescription(
            "Restore the interactive board in its original channel",
          )
          .addStringOption((option) =>
            option
              .setName("id")
              .setDescription("Game code (optional if only one game)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("status")
          .setDescription("Show game status")
          .addStringOption((option) =>
            option
              .setName("id")
              .setDescription("Game code (optional if only one game)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("edit")
          .setDescription("Edit game state (creator or moderator)")
          .addNumberOption((option) =>
            option
              .setName("value")
              .setDescription("New value")
              .setRequired(true),
          )
          .addStringOption((option) =>
            option
              .setName("field")
              .setDescription("State field")
              .setChoices(
                { name: "hp", value: "hp" },
                { name: "imp", value: "imp" },
                { name: "wind", value: "wind" },
                { name: "prey", value: "prey" },
                { name: "predator", value: "predator" },
                { name: "ones", value: "ones" },
                { name: "round", value: "round" },
                { name: "pending", value: "pending" },
              )
              .setRequired(true),
          )
          .addStringOption((option) =>
            option
              .setName("id")
              .setDescription("Game ID (or omit if only one game)")
              .setRequired(false),
          )
          .addIntegerOption((option) =>
            option
              .setName("player")
              .setDescription("Fight player number")
              .setMinValue(1)
              .setMaxValue(2)
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("end")
          .setDescription("End a game")
          .addStringOption((option) =>
            option
              .setName("id")
              .setDescription("Game ID (or omit if only one game)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command.setName("list").setDescription("List your active games"),
      )
      .addSubcommand((command) =>
        command
          .setName("fight")
          .setDescription("Challenge someone to a fight")
          .addUserOption((option) =>
            option
              .setName("opponent")
              .setDescription("Opponent (omit to self-play)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("digestion")
          .setDescription("Start a digestion dice game as predator")
          .addUserOption((option) =>
            option
              .setName("prey")
              .setDescription("Prey (omit to self-play)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("blackjack")
          .setDescription("Heads-up alternating dealer blackjack")
          .addUserOption((option) =>
            option
              .setName("opponent")
              .setDescription("Opponent (omit to self-play)")
              .setRequired(false),
          ),
      )
      .addSubcommand((command) =>
        command
          .setName("holdem")
          .setDescription("Create a 2-8 player Hold'em tournament")
          .addNumberOption((option) =>
            option
              .setName("test_seats")
              .setDescription("Control all seats yourself (2-8)")
              .setMinValue(2)
              .setMaxValue(8)
              .setRequired(false),
          ),
      ),
  );

// ! DO NOT RE IMPLEMENT! BAD TANGERINE!
// .addSubcommand((subcommand) =>
//   subcommand
//     .setName("mastermind")
//     .setDescription("Challenge a computer at a game of the minds"),
// );
