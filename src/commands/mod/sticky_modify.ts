import { ChannelType } from "discord.js";
import { CommandRunArgs } from "../../types.js";

export default async ({ client, interaction }: CommandRunArgs) => {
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

  const channel =
    interaction.options.getChannel("channel") || interaction.channel;
  if (
    !channel ||
    (!channel.isThread() && channel.type !== ChannelType.GuildText)
  ) {
    return interaction.editReply({
      content: "Improper channel type. Use the autofill, if needed",
    });
  }

  const [existing, built] = await client.models.sticky_messages.findOrBuild({
    where: {
      channelId: channel.id,
    },
    defaults: {
      channelId: channel.id,
      data: {
        content: "",
        lastMessage: "",
      },
    },
  });

  const content = interaction.options.getString("content");
  if (!content) {
    return interaction.editReply({
      content: built
        ? "No sticky message"
        : `Current:\n>>> ${existing.data.content}`,
    });
  } else if (content === "delete") {
    if (built) {
      return interaction.editReply({
        content: "No sticky message exists for this channel",
      });
    }

    return existing
      .destroy()
      .then(() =>
        interaction.editReply({
          content: "Removed the sticky message",
        }),
      )
      .catch((err) => {
        console.error("Failed to remove sticky message", channel.id, err);
        return interaction.editReply({
          content: "Something went wrong, try again later (1)",
        });
      });
  }

  try {
    // Update the entry
    existing.data.content = content;
    existing.changed("data", true);
    await existing.save();

    const ourMessage =
      existing.data.lastMessage !== "" &&
      (await channel.messages.fetch(existing.data.lastMessage));

    if (ourMessage) {
      // Edit the existing message
      await ourMessage.edit(content);
    } else {
      // Send new message
      await channel.send(content).then((m) => {
        // Update the DB
        existing.data.lastMessage = m.id;
        existing.changed("data", true);
        return existing.save();
      });
    }

    interaction.editReply({
      content: "Done! Updated the sticky message",
    });
  } catch (err) {
    console.error("Failed to run sticky message command", channel.id, err);
    return interaction.editReply({
      content: "Something went wrong, try again later (2)",
    });
  }
};
