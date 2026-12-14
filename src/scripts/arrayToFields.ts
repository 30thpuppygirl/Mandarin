import { EmbedField } from "discord.js";

export default function <T>(
  array: T[],
  converter: (value: T) => EmbedField,
): EmbedField[][] {
  return array.reduce(
    (acc, value) => {
      const field = converter(value);

      if (acc[acc.length - 1].length < 25) {
        acc[acc.length - 1].push(field);
      } else {
        acc.push([field]);
      }

      return acc;
    },
    [[]] as EmbedField[][],
  );
}
