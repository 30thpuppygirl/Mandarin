import {
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  Message,
  MessageCreateOptions,
  MessageFlags,
  SeparatorSpacingSize,
} from "discord.js";
import showdown from "showdown";
import jsdom from "jsdom";
import wikijs_hash from "./wikijs_hash.js";

function request(path: string, options?: RequestInit) {
  return fetch(path, {
    ...options,
    headers: {
      ...options?.headers,
      Authorization: `Bearer ${process.env.WIKI_KEY}`,
    },
  });
}

/**
 * Identifies a wiki URL and fetches the page's content,
 * returning {@link MessageCreateOptions} for use in a reply
 * @param {Message} message Discord message to parse
 * @returns {Promise<MessageCreateOptions | void>} The
 * message options to reply with, or void if no wiki content
 * was found
 * @example
 * ```js
 * const wikiData = await wiki_from_message(message);
 * if (wikiData) {
 *   await message.reply(wikiData);
 * }
 * ```
 */
export default async function (
  message: Message,
): Promise<MessageCreateOptions | void> {
  if (!process.env.WIKI_URL || !process.env.WIKI_KEY) {
    return;
  }

  const wikiRegex = new RegExp(`(?:${process.env.WIKI_URL})/(.+)`);

  // Match the URL because *somehow* we want it
  const rawUrl = wikiRegex.exec(message.content)?.[0];
  if (!rawUrl) {
    return;
  }

  // Convert to URL object for easier use later
  const url = new URL(rawUrl);

  // Get all sites
  const sites = await request(url.protocol + "//" + url.host + "/_api/sites")
    .then(
      (r) =>
        r.json() as Promise<
          { id: string; hostname: string; theme: { colorPrimary: string } }[]
        >,
    )
    .catch((err) => console.error("Failed to fetch wiki sites", url.host, err));
  if (!sites || !Array.isArray(sites) || sites.length === 0) {
    console.error("Invalid response from sites API", url, sites);
    return;
  }

  // Find the one that matches us
  const site = sites.find((s) => s.hostname === url.host);
  if (!site) {
    console.error("No sites were found for the wiki host", url);
    return;
  }

  // Hash path for use in API. The leading locale is dropped
  // since it's excluded in the hash calculation
  const pageHash = wikijs_hash(url.pathname.replace(/^\/\w+\//, ""));

  // Get page content
  const page = await request(
    url.protocol +
      "//" +
      url.host +
      `/_api/sites/${site.id}/pages/${pageHash}?withContent=true`,
  )
    .then(
      (r) =>
        r.json() as Promise<{
          path: string;
          title: string;
          description: string;
          render: string;
          updatedAt: string;
          iconColor: string;
        }>,
    )
    .catch((err) => console.error("Failed to fetch wiki page", url, err));
  if (!page) {
    return;
  }

  // For sanity's sake, check that the page is the right one
  if (page.path !== url.pathname.replace(/^\/\w+\//, "")) {
    console.error("Page path mismatch", pageHash, url, page);
    return;
  }

  const content = new showdown.Converter().makeMarkdown(
    page.render,
    new jsdom.JSDOM().window.document,
  );
  const output = content
    // Remove extraneous newlines
    .replaceAll(/\n{2,}/g, "\n")
    // Remove dangling HTML tags
    .replaceAll(/<(\w+)[^>]+>(.+?)<[^>]+>/g, "$1:$2")
    // Remove admonitions
    .replaceAll(
      /> (Note|Tip|Important|Warning|Caution)\n(> ([^\n]+)?\n?)+/g,
      "",
    )
    // Remove extraneous newlines
    .replaceAll(/\n{2,}/g, "\n");

  const container = new ContainerBuilder()
    .addTextDisplayComponents((text) =>
      // Wiki content, trimmed if needed
      text.setContent(
        output.length > 512 ? output.slice(0, 512) + "..." : output,
      ),
    )
    .addSeparatorComponents((sep) =>
      // Divider for visual flair
      sep.setDivider(true).setSpacing(SeparatorSpacingSize.Large),
    )
    .addActionRowComponents((row) =>
      // Link to the actual page
      row.addComponents(
        new ButtonBuilder()
          .setLabel("Read more")
          .setStyle(ButtonStyle.Link)
          .setURL(url.toString()),
      ),
    )
    .addTextDisplayComponents((text) =>
      // Last updated timestamp
      text.setContent(
        `Updated: <t:${Math.floor(new Date(page.updatedAt).getTime() / 1000)}:F>`,
      ),
    )
    .setAccentColor(
      Number(`0x${page.iconColor || site.theme.colorPrimary || "000000"}`),
    );

  return {
    components: [container],
    flags: [MessageFlags.IsComponentsV2],
  };
}
