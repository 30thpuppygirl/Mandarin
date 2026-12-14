import { characters } from "../models/characters.js";
import type { Mandarin } from "../types.js";

interface Props<hasUserId extends boolean> {
  client: Mandarin;
  channelId: string;
  userId?: hasUserId extends true ? string : undefined;
}

export default async function <hasUserId extends boolean>(
  props: Props<hasUserId>,
): Promise<characters[]> {
  return props.client.models.characters.findAll({
    where: {
      channelId: props.channelId,
      userId: props.userId,
    },
  });
}
