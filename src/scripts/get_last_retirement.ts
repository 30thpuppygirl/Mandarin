import { retirements } from "../models/retirements.js";
import type { Mandarin } from "../types.js";

interface Props {
  client: Mandarin;
  userId: string;
}

export default async function (props: Props): Promise<retirements | null> {
  return props.client.models.retirements.findByPk(props.userId);
}
