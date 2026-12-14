import {
  Client,
  Interaction,
  LabelBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { queryCooldown } from "../../helpers/mastermind.js";

// const colourLabels = [
//   new LabelBuilder()
//     .setLabel("Valid Colours")
//     .setDescription(Object.keys(COLOURS).join(", ")),
//   new LabelBuilder()
//     .setLabel("Valid Colours")
//     .setDescription(Object.values(COLOURS).join(", ")),
// ];

export default async (
  _client: Client,
  interaction: Interaction,
): Promise<void> => {
  if (!interaction.isButton()) return;
  if (
    !interaction.customId.startsWith("game_mm_guess_") &&
    interaction.customId !== "game_mm_cancel"
  )
    return;
  if (
    interaction.message.interactionMetadata?.user.id !== interaction.user.id
  ) {
    await interaction.reply({
      content: "You cannot guess for someone else's game!",
      flags: ["Ephemeral"],
    });
  }

  if (interaction.customId === "game_mm_cancel") {
    const existingCooldown = queryCooldown(interaction.user.id, "query");
    queryCooldown(interaction.user.id, "set", {
      inGame: false,
      cooldown: existingCooldown?.cooldown ?? Date.now() + 3_600_000,
    });
    await interaction.deferUpdate();

    await Promise.allSettled([
      interaction.editReply({
        components: [],
      }),
      interaction.followUp({
        content: "<@!638180379215396875>, game cancelled",
      }),
    ]);
    return;
  }

  const modal = new ModalBuilder()
    .setTitle("Mastermind Guess")
    .setCustomId(
      "game_mm_form_" + interaction.customId.replace("game_mm_guess_", ""),
    )
    .setLabelComponents(
      new LabelBuilder()
        .setLabel("Enter your guess")
        .setDescription("Separate each colour with a space")
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId("guess")
            .setRequired(true)
            .setPlaceholder("e.g. T Le Ly")
            .setStyle(TextInputStyle.Short),
        ),
      // ...colourLabels,
    );

  await interaction.showModal(modal);
};
