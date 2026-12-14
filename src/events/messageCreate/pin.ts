import { MessageType, type Client, type Message } from "discord.js";

const validTypes = [
  MessageType.Default,
  MessageType.ThreadStarterMessage,
  MessageType.ChatInputCommand,
  MessageType.ContextMenuCommand,
  MessageType.Reply,
];

function feedback(message: Message, content: string) {
  if (!message.channel.isTextBased()) {
    return;
  }
  if (!message.inGuild()) {
    return;
  }

  try {
    message.reply(content);
  } catch {
    message.channel.send(content).catch(() => null);
  }
}
function doPin(target: Message<true>, pinMessage: boolean) {
  if (!target.pinned && pinMessage) {
    target.pin(`Pin added by ${target.author.username} (${target.author.id})`);
  } else if (target.pinned && !pinMessage) {
    target.unpin(
      `Pin removed by ${target.author.username} (${target.author.id})`,
    );
  } else {
    throw new Error("Nothing to do");
  }
}

export default async function (_client: Client, message: Message<true>) {
  if (message.partial) {
    await message.fetch();
  }
  if (!message.inGuild()) {
    return;
  }
  if (message.author.bot) {
    return;
  }

  if (!message.content.match(/^\?(un)?pin$/)) {
    return;
  }
  const pinMessage = message.content === "?pin";

  const target = await message.fetchReference().catch((err) => {
    if (!String(err).includes("MessageReferenceMissing")) console.error(err);
    return null;
  });
  if (!target) {
    feedback(
      message,
      "I couldn't fetch the replied message. Did you reply to one?",
    );
    return;
  }
  if (!validTypes.includes(target.type)) {
    feedback(message, "I can't pin that type of message");
    return;
  }
  if (!target.pinnable) {
    feedback(message, "I can't pin that message");
    return;
  }

  function handlePin(target: Message<true>, pinMessage: boolean) {
    try {
      doPin(target, pinMessage);
    } catch (err) {
      if (String(err).includes("Nothing to do")) {
        feedback(message, "Nothing to do, action was already taken");
      } else {
        console.error(`Failed to manage pin of ${target.url}`, err);
        feedback(message, "An error occurred. I've informed the orchard!");
      }
    }
  }

  const isAssistant =
    message.member?.permissionsIn(message.channel).has("PinMessages") === true;
  if (message.channel.isThread()) {
    if (message.channel.ownerId === message.author.id) {
      handlePin(target, pinMessage);
    } else {
      feedback(message, "Only the owner of the thread may pin messages");
    }
  } else {
    if (isAssistant) {
      handlePin(target, pinMessage);
    } else {
      feedback(message, "You must be an assistant to use this publicly");
    }
  }
}
