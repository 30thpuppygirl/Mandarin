import { v4 } from "uuid"; // we'll use this later

import { ChannelType } from "discord.js";
import { CommandRunArgs } from "../../types.js";

export default async ({ interaction }: CommandRunArgs) => {
  if (!interaction.guild) {
    return interaction.editReply({
      content: "This command can only be used in a server",
    });
  } else if (!interaction.inCachedGuild()) {
    await interaction.guild.fetch();
    return interaction.editReply({
      content: "Server data was not cached, please try again",
    });
  }

  if (!process.env.DISCORD_GENERAL || !process.env.DISCORD_STAFF) {
    return;
  }

  const member = interaction.options.getMember("member");
  if (!member) {
    return interaction.editReply({
      content: "Couldn't find that member. Are they still in the server?",
    });
  }

  const targetChannel = await interaction.guild.channels
    .fetch(process.env.DISCORD_GENERAL)
    .catch((err) =>
      console.error(
        "Failed to fetch target channel for incident",
        member.id,
        err,
      ),
    );
  if (!targetChannel || targetChannel.type !== ChannelType.GuildText) {
    return interaction.editReply({
      content: "Target channel not found or not a thread supported channel",
    });
  }

  const thread = await targetChannel.threads
    .create({
      name: `Moderation Incident (${v4().slice(14, 23)})`,
      type: ChannelType.PrivateThread,
    })
    .catch((err) =>
      console.error("Failed to make thread for incident", member.id, err),
    );

  if (!thread) {
    return interaction.editReply({
      content: "Failed to create thread. Please try again",
    });
  }

  const reason = interaction.options.getString("reason", true);
  // We pass the message URL to the creator
  // Also gives us a reason to use .catch()
  const message = await thread
    .send(`Greetings ${member.toString()},\n\n${reason}`)
    .then((m) =>
      m.edit({
        content: `-# <@&${process.env.DISCORD_STAFF}>\n` + m.content,
      }),
    )
    .catch((err) =>
      console.error(
        "Failed to send starter message or add assistants to incident thread",
        member.id,
        thread.id,
        err,
      ),
    );

  // We prefer having only humans present where possible
  // but this line failing is OK
  thread
    .leave()
    .catch((err) => console.error("Failed to leave thread", thread.id, err));

  if (!message) {
    return interaction.editReply({
      content: `Thread made, but initial message was not properly used. Your reason for copying:\n\`\`\`\n${reason}\n\`\`\``,
    });
  } else {
    return interaction.editReply({
      content: `Success! Created ${message.url}`,
    });
  }
};
