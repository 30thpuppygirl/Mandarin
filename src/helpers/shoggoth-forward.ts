import { ApplicationCommandOptionType, ApplicationCommandType, Routes } from 'discord.js';
import type {
  APIApplicationCommand,
  APIApplicationCommandOption,
  APIApplicationCommandSubcommandGroupOption,
  APIApplicationCommandSubcommandOption,
  ApplicationCommandDataResolvable,
  ChatInputCommandInteraction,
  Client,
} from 'discord.js';
import gameMeta from '../commands/game/meta.js';

const localGroup = gameMeta.toJSON().options?.find(
  (option): option is APIApplicationCommandSubcommandGroupOption =>
    option.type === ApplicationCommandOptionType.SubcommandGroup && option.name === 'shoggoth'
);
if (!localGroup?.options) throw Error('Missing Shoggoth command group.');

const core = localGroup.options;
const coreNames = new Set(core.map((command) => command.name));
let registration: Promise<unknown> = Promise.resolve();

export function withCommandRegistration<T>(run: () => Promise<T>): Promise<T> {
  const next = registration.then(run, run);
  registration = next.catch(() => undefined);
  return next;
}

function group(options: APIApplicationCommandOption[] = []) {
  const match = options.find(
    (option): option is APIApplicationCommandSubcommandGroupOption =>
      option.type === ApplicationCommandOptionType.SubcommandGroup && option.name === 'shoggoth'
  );
  if (!match?.options) throw Error('Missing registered Shoggoth group.');
  return match as APIApplicationCommandSubcommandGroupOption & { options: APIApplicationCommandSubcommandOption[] };
}

function extras(input: unknown): APIApplicationCommandSubcommandOption[] {
  if (!Array.isArray(input) || input.length > 25 - core.length)
    throw Error('Invalid Shoggoth command count.');

  const names = new Set(coreNames);
  return input.map((command) => {
    if (!command || command.type !== ApplicationCommandOptionType.Subcommand ||
        typeof command.name !== 'string' || !/^[a-z0-9_-]{1,32}$/.test(command.name) ||
        names.has(command.name) || typeof command.description !== 'string' ||
        !command.description.trim() || command.description.length > 100 ||
        (command.options !== undefined && (!Array.isArray(command.options) || command.options.length)))
      throw Error('Invalid Shoggoth launcher command.');
    names.add(command.name);
    // Only simple launcher aliases are accepted. Never register arbitrary command
    // groups, functions, permissions, localizations or option handlers from the API.
    return { type: ApplicationCommandOptionType.Subcommand, name: command.name, description: command.description, options: [] };
  });
}

async function registeredGame(client: Client) {
  if (!client.application) throw Error('Discord application is not ready.');
  const commands = await client.rest.get(Routes.applicationCommands(client.application.id)) as APIApplicationCommand[];
  return commands.find((command) => command.type === ApplicationCommandType.ChatInput && command.name === 'game');
}

// Discord keeps the last registered aliases. Preserve those when our normal
// startup registration runs; no request to Shoggoth and no polling is needed.
export async function retainForwardCommands(client: Client, payload: ApplicationCommandDataResolvable[]) {
  const game = payload.find((command) => 'name' in command && command.name === 'game') as
    (ApplicationCommandDataResolvable & { options?: APIApplicationCommandOption[] }) | undefined;
  if (!game) return;
  const remote = await registeredGame(client);
  if (!remote) return;
  const saved = extras(group(remote.options).options.filter((command) => !coreNames.has(command.name)));
  const current = group(game.options);
  current.options = [...core, ...saved];
}

export function registerStartupCommands(client: Client, payload: ApplicationCommandDataResolvable[]) {
  return withCommandRegistration(async () => {
    if (!client.application) throw Error('Discord application is not ready.');
    const commands = client.application.commands;

    try {
      await retainForwardCommands(client, payload);
    } catch (error) {
      console.warn('Could not restore Shoggoth commands; leaving /game unchanged.', error);
      for (const command of payload) {
        if (!('name' in command) || command.name === 'game') continue;
        try {
          await commands.create(command);
        } catch (error) {
          console.error('Failed to register /' + command.name + ':', error);
        }
      }
      return;
    }

    await commands.set(payload);
  });
}

export async function syncForwardCommands(client: Client, interaction: ChatInputCommandInteraction, manifest: unknown) {
  if (interaction.commandName !== 'game' || interaction.options.getSubcommandGroup(false) !== 'shoggoth' ||
      interaction.options.getSubcommand(false) !== 'sync') throw Error('Invalid sync interaction.');
  if (!manifest || typeof manifest !== 'object') throw Error('Missing Shoggoth manifest.');
  const data = manifest as Record<string, unknown>;
  if (data.version !== 1 || data.requestId !== interaction.id || data.user !== interaction.user.id)
    throw Error('Invalid Shoggoth manifest identity.');
  const next = extras(data.commands);

  return withCommandRegistration(async () => {
    const game = await registeredGame(client);
    if (!game || !client.application) throw Error('Register /game before syncing Shoggoth.');
    const current = group(game.options);
    const saved = current.options.filter((command) => !coreNames.has(command.name));
    // A malformed previous alias may be replaced by a valid owner manifest.
    let unchanged = false;
    try {
      unchanged = JSON.stringify(extras(saved)) === JSON.stringify(next);
    } catch { /* replace invalid aliases */ }
    const pinned = core.map((command) => current.options.find((entry) => entry.name === command.name) ?? command);
    if (unchanged && current.options.filter((entry) => coreNames.has(entry.name)).length === core.length)
      return 'Shoggoth commands already up to date (' + next.length + ' additional games).';

    await client.rest.patch(Routes.applicationCommand(client.application.id, game.id), {
      body: { options: game.options?.map((option) => option === current
        ? { ...current, options: [...pinned, ...next] }
        : option) },
    });
    return 'Shoggoth commands synced (' + next.length + ' additional games). Discord may take a little time to refresh.';
  });
}
