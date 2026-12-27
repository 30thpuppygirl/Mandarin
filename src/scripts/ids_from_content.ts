const MATCHER =
  /(?:<#(\d+)>|https?:\/\/(?:\w+\.)?discord\.com\/channels\/(?:\d+)\/(\d+)(?:\/\d+)?)/g;

/**
 * Used in src/events/messageCreate/perma.ts. Probably not
 * useful anywhere else
 */
export default function (content: string): { predIds: string[]; preyIds: string[] } {
  const predIds = new Set<string>(),
    preyIds = new Set<string>();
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
        predIds.add(channelMatch || urlMatch);
      } else {
        preyIds.add(channelMatch || urlMatch);
      }
    }

    // No matches and we've consumed the pred & prey, stop processing
    if (!matchMade && preyIds.size > 0 && predIds.size > 0) {
      break;
    }
  }

  // Remove any duplicates, prioritising prey over pred if a
  // channel is in both
  for (const prey of preyIds) {
    predIds.delete(prey);
  }
  for (const pred of predIds) {
    preyIds.delete(pred);
  }

  return { predIds: Array.from(predIds), preyIds: Array.from(preyIds) };
}
