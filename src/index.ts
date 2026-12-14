import {
  ApplicationCommandDataResolvable,
  Client,
  IntentsBitField,
  Partials,
} from "discord.js";
import dotenv from "dotenv";
import { Sequelize } from "sequelize";
import { initModels } from "./models/init-models.js";
import load_commands from "./scripts/load_commands.js";
import load_events from "./scripts/load_events.js";
import type { Mandarin } from "./types.js";

const isTesting =
  process.env.NODE_ENV === "test" ||
  process.execArgv.includes("--test") ||
  Boolean(process.env.NODE_TEST_CONTEXT) ||
  process.argv.some((arg) => arg.includes("test"));
if (isTesting) {
  console.error(
    "This script is not meant to be tested. Please target specific modules.",
  );
  process.exit(1);
}

if (!process.env.TOKEN) {
  dotenv.config();
}

const client = new Client({
  intents: [
    IntentsBitField.Flags.Guilds,
    IntentsBitField.Flags.GuildMembers,
    IntentsBitField.Flags.GuildMessages,
    IntentsBitField.Flags.MessageContent,
  ],
  partials: [Partials.Message],
}) as Mandarin;

if (
  !process.env.MYSQL_DB ||
  !process.env.MYSQL_USER ||
  !process.env.MYSQL_PASSWD
) {
  console.error(
    "You are missing one of the required MySQL environment variables",
  );
  console.info(!process.env.MYSQL_DB && "MYSQL_DB is missing");
  console.info(!process.env.MYSQL_USER && "MYSQL_USER is missing");
  console.info(!process.env.MYSQL_PASSWD && "MYSQL_PASSWD is missing");
  process.exit(1);
}

try {
  client.sequelize = new Sequelize(
    process.env.MYSQL_DB,
    process.env.MYSQL_USER,
    process.env.MYSQL_PASSWD,
    {
      host: process.env.MYSQL_HOST || "localhost",
      dialect: "mysql",
      logging: process.env.NODE_ENV === "development" ? console.log : false,
      benchmark: process.env.NODE_ENV === "development",
      port: Number(process.env.MYSQL_PORT || 3306),
      dialectOptions: {
        // Only enable if you trust the network path, such
        // as a docker container. Otherwise...
        // !DO NOT ENABLE THIS!
        allowPublicKeyRetrieval: process.env.MYSQL_APKR === "true"
      },
    },
  );

  await client.sequelize.authenticate();
  client.models = initModels(client.sequelize);
  await client.sequelize.sync();
} catch (err) {
  console.error("Sequelize failed to start", err);
  process.exit(1);
}

const commands = await load_commands();
if (commands.size === 0) {
  console.warn("Your bot has no commands. Did initialization run properly?");
}

// Helper to hint the typechecker
function hasApp(client: Client): client is Client<true> {
  return client.application !== undefined;
}

client.on("clientReady", async () => {
  if (!hasApp(client)) {
    return;
  }

  const payload: ApplicationCommandDataResolvable[] = [];
  commands.forEach((data) => payload.push(data.meta.toJSON()));
  console.info(
    `Hello, I am ${client.user.tag} with ${payload.length} commands on the way to Discord`,
  );
  client.application.commands.set(payload);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) {
    return;
  }

  const command = commands.get(interaction.commandName);
  if (!command) {
    return interaction.reply({
      content: "Unknown command. Please restart Discord",
      flags: ["Ephemeral"],
    });
  }

  try {
    await command.run({
      client,
      interaction,
    });
  } catch (err: unknown) {
    console.error("Oops, command failed!", (err as Error).stack || err);
    await interaction.editReply({
      content: "Something went terribly wrong! The orchard has been informed",
      embeds: [],
      components: [],
    });
  }
});

await load_events(client);

client.login(process.env.TOKEN);
