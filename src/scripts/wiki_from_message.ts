import {
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  Message,
  MessageCreateOptions,
  MessageFlags,
  SeparatorSpacingSize,
} from "discord.js";
import jsdom from "jsdom";
import showdown from "showdown";
import wikijs_hash from "./wikijs_hash.js";
import { parseColor } from "./color.js";

type WikiReply = Pick<MessageCreateOptions, "components" | "files"> & {
  flags: MessageFlags.IsComponentsV2[];
};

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
 * Gets an image from a wiki path, returning the file
 * object from the server
 */
async function getImageFromPath(path: string, site: { id: string }) {
  const url = new URL(path, process.env.WIKI_URL);
  const fileName = url.pathname.split("/").pop();
  if (!fileName) {
    console.error("Invalid file name from URL", url);
    return null;
  }

  const query = new URLSearchParams();
  // Use the path based on the URL
  // /_files/PATH/filename.ext => PATH
  query.set("parentPath", "/" + url.pathname.split("/").slice(2, -1).join("/"));
  // Only return images (assets)
  query.set("types", "asset");
  // Exclude additional assets
  query.set("includeAncestors", "false");
  query.set("includeRootFolders", "false");

  // Fetch the tree
  const tree = await request(
    `${process.env.WIKI_URL}/_api/sites/${site.id}/tree?${query.toString()}`,
  )
    .then((r) => r.json())
    .catch(() => null);
  if (!tree || !Array.isArray(tree) || tree.length === 0) {
    console.error(
      "Invalid response from tree API",
      url.pathname.split("/").slice(0, -1).join("/"),
      tree,
    );
    return null;
  }

  const file = tree.find((f) => f.type === "asset" && f.fileName === fileName);
  if (!file) {
    console.error("File not found in tree");
    return null;
  }

  return file as {
    // We only type the properties we need
    id: string;
    fileExt: string;
    mimeType: string;
  };
}

/**
 * Identifies a wiki URL and fetches the page's content,
 * returning {@link WikiReply} for use in a reply
 * @param {Message} message Discord message to parse
 * @returns {Promise<WikiReply | void>} The message options
 * to reply with, or void if no wiki content was found
 * @example
 * ```js
 * const wikiData = await wiki_from_message(message);
 * if (wikiData) {
 *   await message.reply(wikiData);
 * }
 * ```
 */
export default async function (message: Message): Promise<WikiReply | void> {
  if (!process.env.WIKI_URL || !process.env.WIKI_KEY) {
    console.error("No WIKI_URL or WIKI_KEY set in environment");
    return;
  }

  const wikiRegex = new RegExp(`(${process.env.WIKI_URL}/[^\\s>)]+)`);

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
    console.error("Invalid response from page API", url, page);
    return;
  }

  // For sanity's sake, check that the page is the right one
  if (page.path !== url.pathname.replace(/^\/\w+\//, "")) {
    console.error("Page path mismatch", pageHash, url, page);
    return;
  }

  // If we have images, show them via JSDOM queries
  const images = new jsdom.JSDOM(page.render).window.document.querySelectorAll(
    "img",
  );
  const files = [] as AttachmentBuilder[];
  // Prepare the images for inclusion in the reply (We read
  // them later for inclusion in the container)
  for (const imageData of images) {
    if (!imageData.src) continue;

    // Fetch the content
    const image = await getImageFromPath(imageData.src, site);
    if (!image) {
      console.error("Failed to fetch image from path", imageData.src, url);
      continue;
    }

    // Fetch the actual file content
    const fileContent = await request(
      `${process.env.WIKI_URL}/_api/sites/${site.id}/assets/${image.id}/content`,
    )
      .then((r) => r.arrayBuffer())
      .catch((err) =>
        console.error("Failed to fetch image content", imageData.src, url, err),
      );
    if (!fileContent) {
      console.error("Failed to fetch image content", imageData.src, url);
      continue;
    }

    files.push(
      new AttachmentBuilder(Buffer.from(fileContent), {
        name: `${image.id}.${image.fileExt}`,
        // Don't use alt text if it looks like a file name
        description: imageData.alt.match(/\.\w+$/) ? undefined : imageData.alt,
      }),
    );
  }

  // Convert the content to markdown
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
    // Remove spoiler tags
    .replaceAll("SPOILER ", "")
    // Replace images
    .replaceAll(
      /!\[([^\]]*)\]\(<([^)]+)>\)/g,
      `[$1](${url.protocol}//${url.host}$2)`,
    )
    // Remove extraneous newlines
    .replaceAll(/\n{2,}/g, "\n");

  // Prepare the wiki content container
  const color = parseColor(
    page.iconColor || site.theme.colorPrimary || "#000000",
  );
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
    .setAccentColor(color ? [color.r, color.g, color.b] : undefined);

  // Add files as needed
  if (files.length > 0) {
    container.spliceComponents(
      1,
      0,
      new MediaGalleryBuilder().addItems(
        files.map((file) => ({
          media: { url: `attachment://${file.name}` },
          description: file.description?.replace("SPOILER ", "") || undefined,
          spoiler: file.description?.startsWith("SPOILER ") || undefined,
        })),
      ),
    );
  }

  return {
    components: [container],
    flags: [MessageFlags.IsComponentsV2],
    files: files,
  };
}
