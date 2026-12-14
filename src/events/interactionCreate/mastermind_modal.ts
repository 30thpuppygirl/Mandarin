import { Client, EmbedBuilder, Interaction } from "discord.js";
import {
  calculateRound,
  COLOURS,
  createGuessRow,
  decodeCustomId,
  queryCooldown,
  renderGame,
} from "../../helpers/mastermind.js";

export default async function (
  _client: Client,
  interaction: Interaction,
): Promise<void> {
  if (!interaction.isModalSubmit()) return;
  if (!interaction.customId.startsWith("game_mm_form_")) return;

  if (!interaction.deferred) {
    await interaction.deferUpdate();
  }

  const guesses = interaction.fields
    .getTextInputValue("guess")
    .toLowerCase()
    .split(" ")
    .map((c) => {
      const rawColour = c.trim();
      const match = Object.entries(COLOURS).find(
        ([k, v]) =>
          v.toLowerCase() === rawColour || k.toLowerCase() === rawColour,
      );
      return { valid: !!match, colour: match?.[0] as keyof typeof COLOURS };
    });

  if (guesses.length === 0 || guesses.some((g) => !g.valid)) {
    const invalid = guesses.filter((g) => !g.valid).map((g) => g.colour);
    interaction.followUp({
      content: `Please try again, your guess contains invalid colours: ${invalid.join(", ")}`,
      flags: ["Ephemeral"],
    });
    return;
  }

  const board = await interaction
    .fetchReply()
    .then((m) =>
      m.embeds[0].description!.replace("```\n", "").replace("\n```", ""),
    );
  const config = decodeCustomId(
    interaction.customId.replace("game_mm_form_", ""),
  );

  let newBoard;
  try {
    newBoard = renderGame(
      guesses.map((g) => g.colour),
      config,
      board,
    );
  } catch (e: unknown) {
    interaction.followUp({
      content: `Failed to process guess: ${e instanceof Error ? e.message : "Unknown error"}`,
      flags: ["Ephemeral"],
    });
    return;
  }
  const win = newBoard.includes(`${config.l} blacks`);
  const lose = calculateRound(newBoard) > config.r && !win;

  if (win || lose) {
    const existingCooldown = queryCooldown(interaction.user.id, "query");
    queryCooldown(interaction.user.id, "set", {
      inGame: false,
      cooldown: existingCooldown?.cooldown ?? Date.now() + 3_600_000,
    });

    // Game is over, normalize the board to show the correct number of rounds
    newBoard =
      calculateRound(newBoard) <= config.r
        ? newBoard
        : newBoard.replace(/\d+/, String(config.r));
    // Show the true code at the end of the game
    newBoard += `\n\nCode: ${config.a.map((g) => COLOURS[g].slice(0, 4)).join(" ")}`;

    interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setTitle(`Game Board | ${win ? "Win" : "Loss"}`)
          .setColor(win ? 0x00ff00 : 0xff0000)
          .setDescription(`\`\`\`\n${newBoard}\n\`\`\``)
          .setTimestamp(),
      ],
      components: [],
    });
    interaction.followUp({
      content: "<@!638180379215396875>, game has been completed",
      flags: [],
    });
    return;
  }

  await interaction.editReply({
    embeds: [
      new EmbedBuilder()
        .setTitle("Game Board")
        .setColor(0x00ffff)
        .setDescription(`\`\`\`\n${newBoard}\n\`\`\``)
        .setTimestamp(),
    ],
    components: [createGuessRow(config)],
  });
}
