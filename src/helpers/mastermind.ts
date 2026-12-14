import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import {
  existsSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const cacheFile = path.join(import.meta.dirname, "../../mastermind.json");

/**
 * Game configuration data
 */
export interface GameData {
  /** True code / answer */
  a: (keyof typeof COLOURS)[];
  /** Number of colours */
  c: number;
  /** Length of code */
  l: number;
  /** Max number of rounds */
  r: number;
  /**
   * @deprecated
   * Game master's ID, unused and not present
   */
  g?: string;
}
/**
 * Cache entry for a user ID
 */
export interface CacheEntry {
  /** Whether the user is in a game */
  inGame: boolean;
  /** Cooldown timestamp */
  cooldown: number;
}

/**
 * All colours available for use
 */
export const COLOURS = {
  /** Red */
  A: "Apricot",
  /** Orange */
  T: "Tangerine",
  /** Yellow */
  Le: "Lemon",
  /** Green */
  Li: "Lime",
  /** Blue */
  B: "Blueberry",
  /** Purple */
  G: "Grape",
  /** Pink */
  Ly: "Lychee",
  /** White */
  C: "Coconut",
} as const;

/**
 * Calculates a result
 * @param {string[]} guesses Array of guessed colours
 * @param {string[]} trueCode Correct code
 * @returns {[number, number]} Array containing the number of blacks
 * and whites respectively
 */
export function calculateScore(
  guesses: string[],
  trueCode: string[],
): [number, number] {
  if (guesses.length !== trueCode.length) {
    throw new SyntaxError("Guess and answer must be same length");
  }
  if (
    guesses.some((v) => typeof v !== "string") ||
    trueCode.some((v) => typeof v !== "string")
  ) {
    throw new SyntaxError("Guess and answer must be arrays of strings");
  }

  let blacks = 0;
  const whites: Record<string, number> = trueCode
    .reduce(
      (acc, letter) => (acc.includes(letter) ? acc : [...acc, letter]),
      [] as string[],
    )
    .reduce(
      (acc, colour) => {
        if (!trueCode.includes(colour)) {
          // There cannot be any whites for a colour
          // that is not in the answer set
          acc[colour] = 0;
        } else {
          acc[colour] = Math.min(
            trueCode.filter((v) => v === colour).length,
            guesses.filter((v) => v === colour).length,
          );
        }

        return acc;
      },
      {} as Record<string, number>,
    );

  guesses.forEach((guess, index) => {
    if (!trueCode.includes(guess)) {
      return;
    }
    if (trueCode[index] !== guess) {
      return;
    }

    blacks += 1;
    whites[guess] -= 1;
  });

  const allWhites = Object.values(whites).reduce((a, b) => a + b, 0);
  if (process.env.NODE_ENV === "development") {
    console.info(
      `Calculating score\nGuesses: ${guesses.join(", ")}\nTrue code: ${trueCode.join(", ")}\nResult: ${blacks} blacks, ${allWhites} whites`,
    );
  }

  return [blacks, allWhites];
}

/**
 * Calculates the current round number from the game board
 * @param {string} board Rendered game board
 * @returns {number} Current round
 */
export function calculateRound(board: string): number {
  const match = /Round (\d+)/.exec(board);

  return match ? parseInt(match[1], 10) : 0;
}

/**
 * Renders a game of Mastermind
 * @param {(keyof typeof COLOURS)[]} guesses Array of guessed colours
 * @param {GameData} config Game configuration
 * @param {string} [board] Previous board render
 * @returns {string} Rendered game board
 */
export function renderGame(
  guesses: (keyof typeof COLOURS)[],
  config: GameData,
  board?: string,
): string {
  if (!board) {
    return `Apricot's Mastermind - Round 1/${config.r}\n`;
  }

  const currentRound = calculateRound(board);
  const [blacks, whites] = calculateScore(guesses, config.a);

  board = board.replace(
    /Round \d+\/\d+/g,
    `Round ${currentRound + 1}/${config.r}`,
  );
  board += `\nRound ${currentRound}: ${guesses.map((g) => COLOURS[g].slice(0, 4)).join(" ")}\n${blacks} blacks, ${whites} whites`;

  return board;
}

/**
 * Generates a code for Mastermind
 * @param {number} length Length of code to generate
 * @returns {(keyof typeof COLOURS)[]} Generated code
 */
export function generateCode(length: number): (keyof typeof COLOURS)[] {
  return Array.from(
    { length },
    () =>
      Object.keys(COLOURS)[
        Math.floor(Math.random() * Object.keys(COLOURS).length)
      ] as keyof typeof COLOURS,
  );
}

/**
 * NO_TESTS_DISCORDJS
 *
 * Creates a guess {@link ActionRowBuilder}
 * @param {GameData} config Game configuration
 * @returns {ActionRowBuilder<ButtonBuilder>} Compiled row
 */
export function createGuessRow(
  config: GameData,
): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().setComponents(
    new ButtonBuilder()
      .setLabel("Guess the code~")
      .setStyle(ButtonStyle.Primary)
      .setCustomId(`game_mm_guess_${encodeCustomId(config)}`),
    new ButtonBuilder()
      .setLabel("Cancel game")
      .setStyle(ButtonStyle.Danger)
      .setCustomId("game_mm_cancel"),
  );
}

/**
 * NO_TESTS_DISCORDJS
 *
 * Queries a user ID's cooldown status
 * @param {string} userId User ID
 * @param {'query'|'set'} action Action to take
 * @param {number} [value] Time in milliseconds to set cooldown to, if {@link action} is `'set'`
 * @returns {CacheEntry | undefined} Milliseconds left on cooldown, if on cooldown
 */
export function queryCooldown(
  userId: string,
  action: "query" | "set",
  value?: CacheEntry,
): CacheEntry | undefined {
  let cache: Record<string, CacheEntry>;
  try {
    if (!existsSync(cacheFile)) {
      cache = {};
    } else {
      if (statSync(cacheFile).isFile()) {
        cache = JSON.parse(readFileSync(cacheFile, "utf-8"));
      } else {
        console.warn(
          "Removing Mastermind cooldown cache because it's not a file!",
        );
        rmSync(cacheFile);
        cache = {};
      }
    }
  } catch (e) {
    console.error("Error reading Mastermind cooldown cache:", e);
    cache = {
      [userId]: {
        inGame: false,
        cooldown: Date.now() + 60 * 1 * 1000,
      },
    };
  }

  if (action === "query") {
    const entry = cache[userId];
    if (entry && !entry.inGame && entry.cooldown < Date.now()) {
      queryCooldown(userId, "set", undefined);
      return undefined;
    } else {
      return entry;
    }
  }

  if (!value) {
    delete cache[userId];
  } else {
    cache[userId] = value;
  }

  try {
    writeFileSync(cacheFile, JSON.stringify(cache, null, 2));
  } catch (e) {
    console.error("Error writing Mastermind cooldown cache:", e);
  }

  return value;
}

/**
 * Decodes a customId into the game configuration
 * @param {string} customId Custom ID
 * @returns {GameData} Configuration
 */
export function decodeCustomId(customId: string): GameData {
  return JSON.parse(Buffer.from(customId, "base64").toString("utf-8"));
}
/**
 * Encodes game configuration into a customId
 * @param {GameData} data Configuration
 * @returns {string} Base64 encoded string without padding
 */
export function encodeCustomId(data: GameData): string {
  return Buffer.from(JSON.stringify(data))
    .toString("base64")
    .replaceAll("=", "");
}
