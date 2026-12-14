import { ChannelType, type EmbedField, type GuildForumTag } from "discord.js";
import type { Mandarin } from "../types.js";
import remove_threads from "./remove_threads.js";
import search_threads from "./search_threads.js";

interface Props {
  client: Mandarin;
  memberId: string;
}

export default async function (props: Props): Promise<EmbedField[][]> {
  if (!process.env.DISCORD_CHARACTER) {
    return [
      [
        {
          name: "Error",
          value: "The forum channel is not configured.",
          inline: false,
        },
      ],
    ];
  }
  const forum = await props.client.channels.fetch(
    process.env.DISCORD_CHARACTER,
  );
  if (!forum) {
    return [
      [
        {
          name: "Error",
          value: "The forum channel could not be found.",
          inline: false,
        },
      ],
    ];
  }
  if (forum.type !== ChannelType.GuildForum) {
    return [
      [
        {
          name: "Error",
          value: "The configured channel is not a forum",
          inline: false,
        },
      ],
    ];
  }

  const Tags = {} as Record<string, GuildForumTag>;
  for (const tag of forum.availableTags.values()) {
    Tags[tag.name] = tag;
  }
  const STATE_TAGS = [
    [Tags["Pred"], Tags["Prey"], Tags["Switch"]],
    [Tags["Approved"], Tags["Rejected"], "Pending"],
    [
      Tags["Special"],
      Tags["Ticket Available"],
      Tags["No Ticket"],
      Tags["Perma'd"],
      Tags["Retired"],
    ],
  ];

  const characters: EmbedField[] = [];
  const dbThreads = await search_threads<true>({
    channelId: forum.id,
    userId: props.memberId,
    client: props.client,
  });

  if (dbThreads.length > 100) {
    dbThreads.length = 0;
    characters.push({
      name: "Too many characters",
      value: "Quite impressive. You have so many OCs, I can't list them!",
      inline: false,
    });
  }

  function onError(id: string) {
    return (err: Error) => {
      if (!String(err).includes("[10003]")) {
        console.error(
          `Failed to fetch thread ${id}. May need intervention`,
          err,
        );
        return;
      }
      remove_threads({
        client: props.client,
        threadId: id,
      })
        .then(() => {
          console.info(`Cleaned up dead thread ${id}!`);
        })
        .catch((removeErr) => {
          console.error(
            `Failed to clean dead thread ${id}. Needs intervention`,
            removeErr,
          );
        });
    };
  }

  for (const entry of dbThreads) {
    const thread = await forum.threads
      .fetch(entry.threadId)
      .catch(onError(entry.threadId));

    if (!thread) {
      continue;
    }

    let status: string[] = [];
    for (const index in STATE_TAGS) {
      for (const tag of STATE_TAGS[index]) {
        if (typeof tag === "string") {
          if (!status[index]) status[index] = tag;
          break;
        }

        if (thread.appliedTags.includes(tag.id)) {
          status[index] = tag.name;
        }
      }

      if (!status[index]) {
        status[index] = "";
      }
    }
    status = status.filter((s) => s.length > 0);

    let suffix: string = "";
    if (status.join(", ").match(/Approved,.+Ticket/) !== null) {
      suffix = "*";
    } else if (status.join(", ").match(/Approved,.+Special/) !== null) {
      suffix = "✨";
    }
    characters.push({
      name: thread.name + suffix,
      value: `[${status.join(", ")}](${thread.url}/${thread.id})`,
      inline: true,
    });
  }

  return characters.reduce((acc, curr) => {
    const last = acc[acc.length - 1];
    if (!last || last.length >= 25) {
      acc.push([curr]);
    } else {
      last.push(curr);
    }
    return acc;
  }, [] as EmbedField[][]);
}
