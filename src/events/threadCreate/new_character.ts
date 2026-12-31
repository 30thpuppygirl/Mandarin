import { EmbedBuilder, type Message, type ThreadChannel } from 'discord.js';
import get_characters from '../../scripts/get_characters.js';
import process_threads from '../../scripts/process_threads.js';
import type { Mandarin } from '../../types.js';

function checkContent(content: string): string[] {
  const failedValidations: string[] = [];

  // Required terms
  const requiredTerms = [/\bAge\b/i, /\bName\b/i, /\bKinks?\b/i];
  for (const term of requiredTerms) {
    if (!content.match(term)) {
      // console.log(term, content.match(term));
      failedValidations.push(
        'Missing ' + term.source.toLowerCase().replace(/\?/g, '').replace(/\\b/g, '')
      );
    }
  }
  if (!content.match(/\bSexual(ity| Orientation)\b/i)) {
    failedValidations.push('Missing sexuality');
  }
  if (!content.match(/\b(Turn.?off|Limit)s?\b/i)) {
    // console.log("limit", content.match(/(?:Turn.?off|Limit)/i));
    failedValidations.push('Missing limits');
  }

  return failedValidations;
}

/**
 * Validates a URL for safety
 * @param url The URL to validate
 * @returns True if the URL is valid, false otherwise
 */
function urlIsValid(url: string): boolean {
  if (!url.startsWith('https')) {
    return false; // Require HTTPS
  }
  if (/(discord\.(com|gg)|discordapp\.com)/.test(url)) {
    return false; // Don't loopback to Discord
  }

  // https://stackoverflow.com/a/62925185/13785528
  const loopback =
    /\b(127\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|0?10\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|172\.0?1[6-9]\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|172\.0?2[0-9]\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|172\.0?3[01]\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|192\.168\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|169\.254\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)|::1|[fF][cCdD][0-9a-fA-F]{2}(?:[:][0-9a-fA-F]{0,4}){0,7}|[fF][eE][89aAbB][0-9a-fA-F](?:[:][0-9a-fA-F]{0,4}){0,7})(?:\/([789]|1?[0-9]{2}))?\b/;
  if (loopback.test(url)) {
    return false; // Attempted SSRF
  }

  return true;
}

export default async function (client: Mandarin, channel: ThreadChannel) {
  if (!process.env.DISCORD_CHARACTER) {
    return;
  }
  if (channel.parentId !== process.env.DISCORD_CHARACTER) {
    return;
  }
  if (!channel.ownerId) {
    return;
  }

  process_threads({
    client,
    threads: [channel],
    userId: channel.ownerId,
  });

  let message: Message | null = null;
  for (let i = 0; i < 5 && !message; i++) {
    message = await channel.fetchStarterMessage().catch(() => null);
    // TODO: Consider rejecting on non-retriable errors
    if (!message) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  if (!message) return;

  const autoEmbeds: EmbedBuilder[] = [];

  await get_characters({
    client,
    memberId: channel.ownerId,
  })
    .then((groups) =>
      groups.map((group) => group.filter((field) => !field.value.includes(channel.id)))
    )
    .then((groups) =>
      groups.map((group, i, arr) =>
        autoEmbeds.push(
          new EmbedBuilder().setFields(group).setFooter({ text: `Page ${i + 1}/${arr.length}` })
        )
      )
    );
  await channel.send({
    embeds: [
      new EmbedBuilder()
        .setTitle('Character List')
        .setDescription(`Assistants, this is a list of <@${channel.ownerId}>'s existing characters`)
        .setFooter({
          text: '* = Active character',
        }),
      ...autoEmbeds,
    ],
  });

  let failedValidations = checkContent(message.cleanContent);

  // Check the URL to see if that would resolve the issues
  const allUrls =
    /(?:http[s]?:\/\/.)?(?:www\.)?[-a-zA-Z0-9@%._+~#=]{2,256}\.[a-z]{2,6}\b(?:[-a-zA-Z0-9@:%_+.~#?&//=]*)/.exec(
      message.cleanContent
    );
  if (failedValidations.length > 0 && allUrls && allUrls[0] && urlIsValid(allUrls[0])) {
    const controller = new AbortController();
    const abortTimeout = setTimeout(() => controller.abort(), 5000);
    failedValidations = await fetch(allUrls[0], {
      signal: controller.signal,
    })
      .then((r) => {
        clearTimeout(abortTimeout);

        if (!r.ok) return '';
        else return r.text();
      })
      .then((text) => {
        // If this validation fails, fall back to the initial issues
        const results = checkContent(text);
        return results.length > 0 ? failedValidations : [];
      })
      .catch((err) => {
        console.error('Failed to run URL content checks on', message.url, err);
        return failedValidations;
      });
  }

  // Image check
  if (message.attachments.size === 0 && message.embeds.length === 0) {
    failedValidations.push('No image attached');
  }

  // Characters
  const existing = [];
  for (const embed of autoEmbeds) {
    for (const field of embed.data.fields ?? []) {
      if (!field.name.includes('*')) {
        continue;
      }

      existing.push(field.value);
    }
  }
  if (existing.length >= 3) {
    failedValidations.push(
      'Too many active characters (Retire or perma unused ones, do **NOT** delete them)'
    );
  }

  const makeMsg = (msg: string) =>
    `<:yellow:1463381940978716693> | ${msg}\n-# I am a bot and this was performed automatically. Contact Tangerine if this doesn't look right!`;
  if (failedValidations.length === 0) {
    channel.send({
      content: makeMsg("I didn't see any obvious issues, so you should be approved shortly!"),
    });
  } else {
    channel.send({
      content: makeMsg(
        `Your character might be declined by the assistants. The following checks failed:\n- ${failedValidations.join('\n- ')}`
      ),
    });
  }
}
