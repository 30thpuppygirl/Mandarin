import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  type ForumThreadChannel,
  type Message,
} from 'discord.js';
import stripIndents from '../../helpers/stripIndents.js';
import uniqueArray from '../../helpers/uniqueArray.js';
import { type Mandarin } from '../../types.js';
import oxford_comma from '../../scripts/oxford_comma.js';

const MATCHER =
  /(?:<#(\d+)>|https?:\/\/(?:\w+\.)?discord\.com\/channels\/(?:\d+)\/(\d+)(?:\/\d+)?)/g;

// Utility to extract pred and prey IDs from message content
function extractIdsFromContent(content: string): {
  predIds: string[];
  preyIds: string[];
} {
  const predIds: string[] = [],
    preyIds: string[] = [];
  let charType: 'pred' | 'prey' | null = null;

  const lines = content.toLowerCase().split('\n');
  for (const line of lines) {
    // Set the character type for this and the following lines
    if (line.includes('pred') || line.includes('prey')) {
      charType = line.includes('pred') ? 'pred' : 'prey';
    }
    // We haven't hit a valid line yet
    if (!charType) continue;

    let matchMade = false;
    // Match all channel mentions and URLs in the line
    const allMatches = line.matchAll(MATCHER);
    for (const [, channelMatch, urlMatch] of allMatches) {
      // No match continue to next line
      if (!channelMatch && !urlMatch) continue;
      // Mark match made!
      matchMade = true;

      // Add matched ID to array
      if (charType === 'pred') {
        predIds.push(channelMatch || urlMatch);
      } else {
        preyIds.push(channelMatch || urlMatch);
      }
    }

    // No matches and we've consumed the pred & prey, stop processing
    if (!matchMade && preyIds.length > 0 && predIds.length > 0) {
      break;
    }
  }

  return { predIds, preyIds };
}

/**
 * Converts a list of channel IDs to forum thread channels
 */
async function idsToThreads(client: Mandarin, ids: string[]): Promise<ForumThreadChannel[]> {
  const threads: ForumThreadChannel[] = [];
  for (const id of ids) {
    const channel = await client.channels.fetch(id).catch(() => null);

    if (!channel) {
      continue;
    }
    // Forum thread channels are considered "public" threads
    if (channel.type !== ChannelType.PublicThread) {
      continue;
    }
    if (channel.parent?.type !== ChannelType.GuildForum) {
      continue;
    }

    threads.push(channel);
  }
  return threads;
}

export default async function (client: Mandarin, message: Message) {
  if (message.partial) {
    await message.fetch();
  }
  if (!message.inGuild()) {
    return;
  }
  if (message.author.bot) {
    return;
  }
  if (!process.env.DISCORD_PERMA) {
    return;
  }
  // Non-canon - ignore this post!
  if (message.content.match(/non[- ]?canon/i)) {
    return;
  }

  async function makeThreadAndSend(content: string) {
    if (inThread) {
      console.warn(`Private thread <#${message.channelId}> | ${content}`);
      return;
    }

    // console.warn("ebebebebeb", content);
    try {
      const thread = message.channel.isThread()
        ? message.channel // Channel is already a thread!
        : message.hasThread
          ? message.thread // Grab existing thread
          : await message.startThread({
              // Make a new one
              name: message.content.split('\n')[0].slice(0, 97),
              reason: 'Creating feedback thread',
            });
      if (!thread) throw new Error('Somehow failed to get the thread for perma feedback');
      if (!thread.isSendable()) {
        return;
      }
      thread.send({
        content: `<:yellow:1463381940978716693> | ${message.author.toString()}, ${content}`,
      });
    } catch (err: unknown) {
      console.error('Failed to send notification', (err as Error).stack || err);
    }
  }

  const inThread = message.channel.isThread();
  if (inThread) {
    if (
      message.channel.id !== message.id || // not the starter message
      message.channel.invitable === null // invitable is null on public threads
    ) {
      return;
    }
    // no-op unless dev
    if (message.author.id !== '638180379215396875') {
      // added in case i build this by mistake
      console.warn('Private thread skipped!');
      return;
    }
    // don't fire on random threads
    if (message.channel.parentId !== process.env.DISCORD_PERMA) {
      console.warn('Private thread skipped, not in perma channel');
      return;
    }

    makeThreadAndSend(
      'Tangerine authorised private post. No action to take unless other messages appear'
    );
  } else {
    if (message.channel.id !== process.env.DISCORD_PERMA) {
      return;
    }
  }
  // console.info("passed all checks, begin processing");

  const { preyIds, predIds } = extractIdsFromContent(message.content);
  // console.info(preyIds);

  // Just verify we picked up the prey and preds
  if (!preyIds || preyIds.length === 0) {
    // console.warn("Nothing for me to do, no prey IDs found");
    makeThreadAndSend(`prey ID is missing`);
    return;
  }
  if (!predIds || predIds.length !== 1) {
    // console.warn("Nothing for me to do, no pred ID found");
    makeThreadAndSend(`pred ID is missing`);
    return;
  }

  const predThreads = await idsToThreads(client, predIds);
  const invalidPreds = predIds.filter((id) => !predThreads.some((thread) => thread.id === id));
  if (invalidPreds.length > 0) {
    makeThreadAndSend(`pred ID is invalid - ${invalidPreds.join(', ')}`);
    return;
  }

  const preyThreads = await idsToThreads(client, preyIds);
  const invalidPreys = preyIds.filter((id) => !preyThreads.some((thread) => thread.id === id));
  if (invalidPreys.length > 0) {
    makeThreadAndSend(`prey ID is invalid - ${invalidPreys.join(', ')}`);
    return;
  }

  // A pred didn't author the perma
  if (!predThreads.some((pred) => pred.ownerId === message.author.id)) {
    makeThreadAndSend("perma posts must be made by a pred's author");
    return;
  }

  // Someone tried self RP. One of the prey shares the same
  // author as a pred
  const selfOwned = preyThreads.filter((prey) =>
    predThreads.some((pred) => pred.ownerId === prey.ownerId)
  );
  if (selfOwned.length > 0) {
    makeThreadAndSend(
      `one or more prey share the pred's author - ${selfOwned.map((prey) => prey.id).join(', ')}`
    );
    return;
  }

  // Verify all affected parties are mentioned
  for (const pred of predThreads) {
    if (!message.mentions.parsedUsers.has(pred.ownerId)) {
      makeThreadAndSend(`pred's author is not mentioned in message - <#${pred.id}>`);
      return;
    }
  }
  for (const prey of preyThreads) {
    if (!message.mentions.parsedUsers.has(prey.ownerId)) {
      makeThreadAndSend(`prey's author is not mentioned in message - <#${prey.id}>`);
      return;
    }
  }

  // Template leader to the messages
  const formattedPreds = oxford_comma(...predThreads.map((p) => p.toString()));
  const leader = `Courtesy of ${formattedPreds} in a [new entry](${message.url}),`;
  for (const prey of preyThreads) {
    if (!prey.parent) {
      makeThreadAndSend(`prey ID is missing a parent - ${prey.id}`);
      continue;
    }

    const tags = prey.parent.availableTags;
    const specialTags = {
      "Perma'd": tags.find((tag) => tag.name === "Perma'd")?.id,
      'No Ticket': tags.find((tag) => tag.name === 'No Ticket')?.id,
      'Ticket Available': tags.find((tag) => tag.name === 'Ticket Available')?.id,
      Retired: tags.find((tag) => tag.name === 'Retired')?.id,
    } as Record<string, string>;

    if (prey.appliedTags.includes(specialTags['Retired'])) {
      // console.warn("Nothing for me to do, retired");
      makeThreadAndSend(`prey ID is retired - ${prey.url}`);
      continue;
    } else if (prey.appliedTags.includes(specialTags["Perma'd"])) {
      // console.warn("Nothing for me to do, already perma'd");
      makeThreadAndSend(`prey ID is perma'd - ${prey.url}`);
      continue;
    } else if (prey.appliedTags.includes(specialTags['No Ticket'])) {
      await prey.setAppliedTags(
        uniqueArray([
          specialTags["Perma'd"],
          ...prey.appliedTags.filter((tag) => Object.values(specialTags).every((t) => t !== tag)),
        ]),
        "Character perma'd with no ticket"
      );
      await prey.send(
        `<:red:1463381995596812389> | *${leader} lacks a ticket prevent the inevitable.*`
      );
    } else if (prey.appliedTags.includes(specialTags['Ticket Available'])) {
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`perma:ticket_yes`)
          .setLabel('Using my ticket')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(`perma:ticket_no`)
          .setLabel('Not using my ticket')
          .setStyle(ButtonStyle.Danger)
      );
      const msg = stripIndents(
        `<a:flashing_yellow:1463381971051745576> | *${leader} the conductor's PA approaches;* "Tickets please!"
        -# cc; <@${prey.ownerId}>`
      );
      await prey.send({ content: msg, components: [row] });
    } else {
      // No ticket!
      await prey.setAppliedTags(
        uniqueArray([
          specialTags["Perma'd"],
          ...prey.appliedTags.filter((tag) => Object.values(specialTags).every((t) => t !== tag)),
        ]),
        "Character perma'd with no ticket"
      );
      await prey.send(
        stripIndents(
          `<:red:1463381995596812389> | *${leader} lacks a ticket prevent the inevitable.*
        -# Approval was not granted, so no ticket can be used`
        )
      );
    }

    return;
  }
  for (const pred of predThreads) {
    if (!pred.parent) {
      makeThreadAndSend(`pred ID is missing a parent - ${pred.id}`);
      continue;
    }

    await pred.send(
      `${pred.toString()} claimed ${oxford_comma(...preyThreads.map((p) => p.toString()))} in a [new entry](${message.url})`
    );
  }
}
