import {
  AttachmentBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { CommandRunArgs } from "../../types.js";
import { Temporal } from "@js-temporal/polyfill";

async function pcall(
  func: (...args: unknown[]) => unknown,
  ...args: unknown[]
): Promise<[boolean, unknown]> {
  try {
    const returnVal = await func(...args);
    return [true, returnVal];
  } catch (err: unknown) {
    return [false, String((err as Error).stack || err)];
  }
}

const stringify = (obj: object) => JSON.stringify(obj, null, 2);

export default async ({ interaction }: CommandRunArgs) => {
  const ephemeral = interaction.options.getBoolean("ephemeral", true);
  try {
    await interaction.deferReply({ flags: ephemeral ? ["Ephemeral"] : [] });
  } catch {
    return;
  }

  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.editReply({
      content: "You are not authorised",
    });
  }

  const start = Temporal.Now.instant();
  const [success, result] = await pcall(() =>
    eval(interaction.options.getString("js", true)),
  );

  let data: string;
  if (success) {
    try {
      data = stringify({ result });
    } catch (err: unknown) {
      data = stringify({
        parse_failed: String((err as Error).stack || err),
        raw: String(result),
      });
    }
  } else {
    data = stringify({
      error: String(result),
    });
  }

  const attachment = new AttachmentBuilder(Buffer.from(data));
  attachment.setName("result.json");
  attachment.setDescription("Result from the evaluated code");

  const diff = Temporal.Now.instant().since(start);

  let unit: "microseconds" | "milliseconds" | "seconds" = "seconds";
  const us = diff.total("microseconds");
  if (us < 1000) unit = "microseconds";
  else if (us < 1_000_000) unit = "milliseconds";

  return interaction.followUp({
    embeds: [
      new EmbedBuilder()
        .setTitle(success ? "Evaluated!" : "Failed Execution")
        .setDescription(
          `Completed the run after \`${diff.total(unit)} ${unit}\`. See the attachment for results`,
        )
        .setColor(success ? 0x00ff00 : 0xff0000),
    ],
    files: [attachment],
    flags: ephemeral ? ["Ephemeral"] : [],
  });
};
