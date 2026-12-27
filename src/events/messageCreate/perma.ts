import { ActionRowBuilder, ButtonBuilder, ButtonStyle, type Message } from 'discord.js';
import stripIndents from '../../helpers/stripIndents.js';
import uniqueArray from '../../helpers/uniqueArray.js';
import ids_from_content from '../../scripts/ids_from_content.js';
import ids_to_threads from '../../scripts/ids_to_threads.js';
import oxford_comma from '../../scripts/oxford_comma.js';
import send_in_thread from '../../scripts/send_in_thread.js';
import { type Mandarin } from '../../types.js';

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

    send_in_thread(
      message,
      'Tangerine authorised private post. No action to take unless other messages appear'
    );
  } else {
    if (message.channel.id !== process.env.DISCORD_PERMA) {
      return;
    }
  }

  // Just verify we picked up the prey and preds
  const { preyIds, predIds } = ids_from_content(message.content);
  if (!preyIds || preyIds.length === 0) {
    send_in_thread(message, `prey ID is missing`);
    return;
  }
  if (!predIds || predIds.length === 0) {
    send_in_thread(message, `pred ID is missing`);
    return;
  }

  const predThreads = await ids_to_threads(client, predIds);
  const invalidPreds = predIds.filter((id) => !predThreads.some((thread) => thread.id === id));
  if (invalidPreds.length > 0) {
    send_in_thread(message, `pred ID is invalid - ${invalidPreds.join(', ')}`);
    return;
  }
  const preyThreads = await ids_to_threads(client, preyIds);
  const invalidPreys = preyIds.filter((id) => !preyThreads.some((thread) => thread.id === id));
  if (invalidPreys.length > 0) {
    send_in_thread(message, `prey ID is invalid - ${invalidPreys.join(', ')}`);
    return;
  }

  // A pred didn't author the perma
  if (!predThreads.some((pred) => pred.ownerId === message.author.id)) {
    send_in_thread(message, "perma posts must be made by a pred's author");
    return;
  }

  // Someone tried self RP. One of the prey shares the same
  // author as a pred
  const selfOwned = preyThreads.filter((prey) =>
    predThreads.some((pred) => pred.ownerId === prey.ownerId)
  );
  if (selfOwned.length > 0) {
    send_in_thread(message,
      `one or more prey share the pred's author - ${selfOwned.map((prey) => prey.id).join(', ')}`
    );
    return;
  }

  // Verify all affected parties are mentioned
  for (const pred of predThreads) {
    if (!message.mentions.parsedUsers.has(pred.ownerId)) {
      send_in_thread(message, `pred's author is not mentioned in message - <#${pred.id}>`);
      return;
    }
    if (!pred.parent) {
      send_in_thread(message, `pred ID is missing a parent - ${pred.id}`);
      return;
    }

    const tags = pred.parent.availableTags;
    const specialTags = {
      "Perma'd": tags.find((tag) => tag.name === "Perma'd")?.id,
      Rejected: tags.find((tag) => tag.name === 'Rejected')?.id,
      Retired: tags.find((tag) => tag.name === 'Retired')?.id,
    } as Record<string, string>;

    if (pred.appliedTags.includes(specialTags['Retired'])) {
      send_in_thread(message, `pred ID is retired - ${pred.url}`);
      return;
    } else if (pred.appliedTags.includes(specialTags['Rejected'])) {
      send_in_thread(message, `pred ID is rejected - ${pred.url}`);
      return;
    } else if (pred.appliedTags.includes(specialTags["Perma'd"])) {
      send_in_thread(message, `pred ID is perma'd - ${pred.url}`);
      return;
    }
  }
  for (const prey of preyThreads) {
    if (!message.mentions.parsedUsers.has(prey.ownerId)) {
      send_in_thread(message, `prey's author is not mentioned in message - <#${prey.id}>`);
      return;
    }
    if (!prey.parent) {
      send_in_thread(message, `prey ID is missing a parent - ${prey.id}`);
      return;
    }

    const tags = prey.parent.availableTags;
    const specialTags = {
      "Perma'd": tags.find((tag) => tag.name === "Perma'd")?.id,
      Rejected: tags.find((tag) => tag.name === 'Rejected')?.id,
      Retired: tags.find((tag) => tag.name === 'Retired')?.id,
    } as Record<string, string>;

    if (prey.appliedTags.includes(specialTags['Retired'])) {
      send_in_thread(message, `prey ID is retired - ${prey.url}`);
      return;
    } else if (prey.appliedTags.includes(specialTags['Rejected'])) {
      send_in_thread(message, `prey ID is rejected - ${prey.url}`);
      return;
    } else if (prey.appliedTags.includes(specialTags["Perma'd"])) {
      send_in_thread(message, `prey ID is perma'd - ${prey.url}`);
      return;
    }
  }

  const readRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Read more~').setURL(message.url)
  );

  // Template leader to the messages
  const formattedPreds = oxford_comma(...predThreads.map((p) => p.toString()));
  const leader = `Courtesy of ${formattedPreds} in a new entry,`;
  for (const prey of preyThreads) {
    if (!prey.parent) {
      send_in_thread(message, `prey ID is missing a parent - ${prey.id}`);
      continue;
    }

    const tags = prey.parent.availableTags;
    const specialTags = {
      "Perma'd": tags.find((tag) => tag.name === "Perma'd")?.id,
      'No Ticket': tags.find((tag) => tag.name === 'No Ticket')?.id,
      'Ticket Available': tags.find((tag) => tag.name === 'Ticket Available')?.id,
    } as Record<string, string>;

    if (prey.appliedTags.includes(specialTags['No Ticket'])) {
      await prey.setAppliedTags(
        uniqueArray([
          specialTags["Perma'd"],
          ...prey.appliedTags.filter((tag) => Object.values(specialTags).every((t) => t !== tag)),
        ]),
        "Character perma'd with no ticket"
      );
      await prey.send({
        content: `<:red:1463381995596812389> | *${leader} ${prey.toString()} has been permanently removed from the manifest due to a lack of a ticket.*`,
        components: [readRow],
      });
    } else if (prey.appliedTags.includes(specialTags['Ticket Available'])) {
      const actionRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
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
      await prey.send({ content: msg, components: [readRow, actionRow] });
    } else {
      // No ticket!
      await prey.setAppliedTags(
        uniqueArray([
          specialTags["Perma'd"],
          ...prey.appliedTags.filter((tag) => Object.values(specialTags).every((t) => t !== tag)),
        ]),
        "Character perma'd with no ticket"
      );
      await prey.send({
        content: stripIndents(
          `<:red:1463381995596812389> | *${leader} lacks a ticket prevent the inevitable.*
        -# Approval was not granted, so no ticket can be used`
        ),
        components: [readRow],
      });
    }
  }

  const formattedPrey = oxford_comma(...preyThreads.map((p) => p.toString()));
  for (const pred of predThreads) {
    if (!pred.parent) {
      send_in_thread(message, `pred ID is missing a parent - ${pred.id}`);
      continue;
    }

    await pred.send({
      content: `<:yellow:1463381940978716693> | *${formattedPreds} claimed ${formattedPrey} in a new entry.*`,
      components: [readRow],
    });
  }
}
