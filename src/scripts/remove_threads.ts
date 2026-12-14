import type { Mandarin } from "../types.js";

interface Props {
  client: Mandarin;
  threadId: string;
}

export default async function (props: Props): Promise<void> {
  const thread = await props.client.models.characters
    .findByPk(props.threadId)
    .catch((err) =>
      console.error("Failed to get thread for removal", props.threadId, err),
    );

  if (!thread) {
    return;
  } else {
    thread.destroy();
  }
}
