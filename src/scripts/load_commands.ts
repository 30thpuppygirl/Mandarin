import { existsSync, type PathLike, readdirSync, statSync } from "node:fs";
import type { CommandMap } from "../types.js";
import path from "node:path";

function isFile(file: PathLike) {
  return existsSync(file) && statSync(file).isFile();
}
function isDir(dir: PathLike) {
  return existsSync(dir) && statSync(dir).isDirectory();
}
function toRelative(...paths: string[]) {
  return path.join(import.meta.dirname, ...paths);
}

export default async (): Promise<CommandMap> => {
  const commands: CommandMap = new Map();
  if (!isDir(toRelative("../commands"))) {
    console.warn("No commands directory found");
    return commands;
  }

  const holders = readdirSync(toRelative("../commands"));
  for (const holder of holders) {
    const currentPath = toRelative(`../commands/${holder}`);
    if (!isDir(currentPath)) {
      console.warn(`Not a directory: commands/${holder}`);
      continue;
    }
    if (!isFile(currentPath + "/meta.js")) {
      console.warn(`Not a file: commands/${holder}/meta.js`);
      continue;
    }
    if (!isFile(currentPath + "/run.js")) {
      console.warn(`Not a file: commands/${holder}/run.js`);
      continue;
    }

    try {
      commands.set(holder, {
        meta: (await import(currentPath + "/meta.js")).default,
        run: (await import(currentPath + "/run.js")).default,
      });
      console.info(`Loaded commands/${holder}`);
    } catch (err: unknown) {
      console.warn(`Failed commands/${holder} ->`, (err as Error).stack || err);
    }
  }

  return commands;
};
