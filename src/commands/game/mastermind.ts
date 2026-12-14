import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  EmbedBuilder,
} from "discord.js";
import {
  COLOURS,
  createGuessRow,
  GameData,
  generateCode,
  queryCooldown,
  renderGame,
} from "../../helpers/mastermind.js";
import stripIndents from "../../helpers/stripIndents.js";
import { CommandRunArgs } from "../../types.js";

export default async function ({ client, interaction }: CommandRunArgs) {
  const cooldown = queryCooldown(interaction.user.id, "query");
  if (cooldown) {
    await interaction.editReply({
      content: cooldown.inGame
        ? "You have an active game"
        : `You can start a new game <t:${Math.floor(cooldown.cooldown / 1000)}:R>`,
    });
    return;
  }

  // We must editReply() first otherwise followUp() will edit the reply
  await interaction.editReply({
    content: "You must agree to the rules first",
  });

  const rules = await interaction.followUp({
    content: "You must agree to the following rules before playing",
    embeds: [
      new EmbedBuilder()
        .setTitle("Mastermind | Rules")
        .setDescription(
          stripIndents(`
          1. The GM is ${interaction.options.getUser("gm")?.toString() ?? client.user!.toString()}
          1. At the beginning of the game, the GM generates a secret code of colours
          1. The code may be any combination of the following colours: ${Object.values(COLOURS).join(", ")}
          1. The code may contain duplicate colours and the order matters
          1. The code is 6 colours long
          1. The player has a limited number of rounds to guess the code (6 if playing against Mandarin)
          1. Each round, the player submits a guess of colours
          1. The GM provides feedback on the guess in the form of black and white marks (The order of marks does not correspond to the order of colours)
          1. Black = correct colour and position
          1. White = correct colour but wrong position
          1. The player wins if they guess the code within the allowed number of rounds
          1. **Whether you win or lose, you are gambling with an OC you own**. Loss will be a perma, cancellation will be an alternate punishment.
          1. You may only start a new game after 10 minutes or the current game has been completed or cancelled, whichever is later
          `),
        )
        .setColor(0xf00) // #FF0000
        .setTimestamp(),
    ],
    components: [
      new ActionRowBuilder<ButtonBuilder>().setComponents(
        new ButtonBuilder()
          .setLabel("I agree")
          .setStyle(ButtonStyle.Success)
          .setCustomId("game_mm_agree"),
        new ButtonBuilder()
          .setLabel("I decline")
          .setStyle(ButtonStyle.Danger)
          .setCustomId("game_mm_decline"),
      ),
    ],
    flags: ["Ephemeral"],
  });

  const ruleInteraction = await rules.awaitMessageComponent({
    time: 60_000,
    componentType: ComponentType.Button,
    filter: (i) => i.user.id === interaction.user.id,
  });

  if (ruleInteraction) {
    await ruleInteraction.deferUpdate();
  }
  if (!ruleInteraction || ruleInteraction.customId !== "game_mm_agree") {
    await interaction.editReply({
      content: "Rules not agreed to, game cancelled",
    });
    if (ruleInteraction) {
      await ruleInteraction.deleteReply().catch(() => null);
    }
    return;
  } else {
    await ruleInteraction.editReply({
      components: [],
    });
  }

  const config: GameData = {
    a: generateCode(6),
    l: 6,
    r: 6,
    c: 8,
  };

  queryCooldown(interaction.user.id, "set", {
    inGame: true,
    cooldown: Date.now() + 600_000,
  });
  await interaction.editReply({
    content: "",
    embeds: [
      new EmbedBuilder()
        .setTitle("Game Board")
        .setDescription(`\`\`\`\n${renderGame([], config)}\n\`\`\``)
        .setTimestamp(),
    ],
    components: [createGuessRow(config)],
  });
  return;
}
