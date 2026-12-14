import { type Client, type Message } from "discord.js";
import forumType from "../../helpers/forumType.js";
import uniqueArray from "../../helpers/uniqueArray.js";

export default async function (client: Client, message: Message) {
  if (message.id !== message.channel.id) {
    return;
  }
  if (!message.inGuild()) {
    return;
  }
  const thread = message.channel;
  if (!forumType(thread)) {
    return;
  }

  function sendNotice() {
    if (!forumType(thread)) {
      return;
    }
    if (!thread.isSendable()) {
      return;
    }

    const lines = [
      "<:red:1463381995596812389> | Permanently rejected due to original message deletion. You may **NOT** use them",
      // TODO: Remove hardcoded ID
      `-# cc; <@${thread.ownerId || "1"}>`,
    ];
    return thread.send({
      content: lines.join("\n"),
    });
  }

  const tagsToRemove: string[] = [];
  let rejected;
  for (const tag of thread.parent.availableTags) {
    if (tag.name.match(/ticket/i)) {
      tagsToRemove.push(tag.id);
    }
    if (tag.name.match(/approved/i)) {
      tagsToRemove.push(tag.id);
    }
    if (tag.name.match(/reject/i)) {
      rejected = tag;
    }
  }
  if (!rejected) {
    sendNotice();
    return;
  }

  await thread.setAppliedTags(
    uniqueArray([
      rejected.id,
      ...thread.appliedTags.filter((t) => !tagsToRemove.includes(t)),
    ]),
    "Author removed original message",
  );
  await sendNotice();
  await thread.setLocked(true, "Author removed original message");
}
