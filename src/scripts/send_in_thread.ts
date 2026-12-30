import { Message, ThreadChannel } from 'discord.js';

async function resolveThread(message: Message): Promise<ThreadChannel | null | void> {
  if (message.channel.isThread()) {
    return message.channel;
  }
  if (message.hasThread) {
    return message.thread;
  }

  return message
    .startThread({
      name: message.content.split('\n')[0].slice(0, 97),
      reason: 'Replying to a user in a thread',
    })
    .catch((e) => console.error(`Failed to create thread for ${message.url}:`, e));
}

export default async function (message: Message, content: string) {
  const thread = await resolveThread(message);
  if (!thread) {
    return;
  }
  if (!thread.isSendable()) {
    return;
  }

  thread.send({
    content: `<:yellow:1463381940978716693> | ${message.author.toString()}, ${content}`,
  });
}
