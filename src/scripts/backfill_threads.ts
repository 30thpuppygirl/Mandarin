import { ChannelType, type ThreadChannel } from "discord.js";
import { type Mandarin } from "../types.js";
import process_threads from "./process_threads.js";

interface Props {
  progress?: (
    threadsProcessed: number,
    threadsLeft: number,
    usersProcessed: number,
  ) => unknown;
  client: Mandarin;
  channelId: string;
  userId?: string;
  force?: boolean;
}

export default async function (props: Props): Promise<void> {
  const forum = await props.client.channels.fetch(props.channelId);
  if (!forum || forum.type !== ChannelType.GuildForum) {
    return;
  }

  console.info(`Requesting ${props.channelId}'s threads from Discord`);

  const allThreads = [
    ...(await forum.threads.fetchActive()).threads.values(),
  ] as ThreadChannel[];
  await process_threads({
    client: props.client,
    threads: allThreads,
    progress: props.progress,
    userId: props.userId,
  });

  console.info(
    `All active threads from ${props.channelId} have arrived. Sending to processing`,
  );

  let hasMore = true,
    before = undefined;
  while (hasMore) {
    const result = await forum.threads.fetchArchived({ limit: 50, before });
    console.info("Fetching archive threads from Discord before", before);

    await process_threads({
      client: props.client,
      threads: [...result.threads.values()] as ThreadChannel[],
      progress: props.progress,
      userId: props.userId,
    });
    hasMore = result.hasMore ?? false;
    before = result.threads.last()?.id;

    // Rate limit ourselves to not spam Discord
    await new Promise((r) => setTimeout(r, 2_000));
  }
  console.log(`All threads from ${props.channelId} have been processed!`);

  return;
}
