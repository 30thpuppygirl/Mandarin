import { PublicThreadChannel, TextChannel } from "discord.js";
import backfill_threads from "../../scripts/backfill_threads.js";
import process_threads from "../../scripts/process_threads.js";
import remove_threads from "../../scripts/remove_threads.js";
import { CommandRunArgs } from "../../types.js";

export default async ({ client, interaction }: CommandRunArgs) => {
  try {
    await interaction.deferReply();
  } catch {
    return;
  }

  const index =
    interaction.options.getSubcommandGroup(true) +
    "_" +
    interaction.options.getSubcommand(true);

  switch (index) {
    case "threads_load": {
      console.log("Running the oh so special threads_load_threads hook!");
      let nextLog = 0;
      await backfill_threads({
        client,
        channelId: interaction.options.getChannel("channel", true).id,
        userId: interaction.options.getUser("user")?.id,
        progress(threadsProcessed, threadsLeft, usersProcessed) {
          if (threadsProcessed < nextLog) return;
          nextLog += threadsProcessed + 10;

          interaction.editReply({
            content: `Actively processing threads!\n- Processed: ${threadsProcessed}\n- Left: ${threadsLeft}\n- Unique users: ${usersProcessed}`,
          });
          if (threadsProcessed >= threadsLeft) {
            nextLog = 0;
          }
        },
      });
      interaction.editReply({
        content: "All threads have been processed!",
      });
      break;
    }
    case "threads_add": {
      const thread = interaction.options.getChannel(
        "thread",
        true,
      ) as PublicThreadChannel;
      if (!thread.parentId) {
        return interaction.editReply({
          content:
            "This thread does not have a parent channel, cannot process.",
        });
      }

      process_threads({
        threads: [thread],
        client,
      });
      interaction.editReply({
        content: "Thread has been added to the database!",
      });
      break;
    }
    case "threads_remove": {
      const thread = interaction.options.getChannel(
        "thread",
        true,
      ) as PublicThreadChannel;
      if (!thread.parentId) {
        return interaction.editReply({
          content:
            "This thread does not have a parent channel, cannot process.",
        });
      }

      remove_threads({
        client,
        threadId: thread.id,
      });
      interaction.editReply({
        content: "Thread has been removed from the database!",
      });
      break;
    }
    case "events_thread_create": {
      try {
        client.emit(
          // @ts-expect-error Manual emit of the threadCreate event
          "threadCreate",
          interaction.options.getChannel("thread", true),
        );
        interaction.editReply({
          content: "Thread create event triggered!",
        });
      } catch(err) {
        interaction.editReply({
          content: `threadCreate event failed to trigger: ${String(err)}`,
        });
      }
      break;
    }
    case "events_guild_member_remove": {
      const member = await interaction.guild?.members.fetch(interaction.options.getUser("member", true).id);
      if (!member) {
        interaction.editReply({
          content: "no. they just dont exist"
        });
        return;
      }

      try {
        client.emit("guildMemberRemove", member);
        interaction.editReply({
          content: "Guild member remove event triggered!",
        });
      } catch(err) {
        interaction.editReply({
          content: `guildMemberRemove event failed to trigger: ${String(err)}`,
        });
      }
      break;
    }
    case "message_perma": {
      const channel = (interaction.options.getChannel("channel") ||
        interaction.channel) as TextChannel | null | undefined;
      if (!channel || !channel.guild || !channel.isTextBased()) {
        return interaction.editReply({
          content: "Invalid channel supplied",
        });
      }
      const message = await channel.messages.fetch(
        interaction.options.getString("message", true),
      );
      if (!message) {
        return interaction.editReply({
          content: "Invalid message supplied",
        });
      }

      client.emit("messageCreate", message);
      interaction.editReply({
        content: "Message create event triggered!",
      });
      break;
    }
    default: {
      interaction.editReply({
        content: "Respectfully, what the fuck?",
      });
      break;
    }
  }
};
