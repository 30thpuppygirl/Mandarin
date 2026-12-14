import { Client } from "discord.js";
import { existsSync, type PathLike, readdirSync, statSync } from "node:fs";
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

export default async (client: Client): Promise<void> => {
  if (!isDir(toRelative("../events"))) {
    console.warn("No events directory found");
    return;
  }

  const eventNames = readdirSync(toRelative("../events"));
  for (const eventName of eventNames) {
    if (!isDir(toRelative(`../events/${eventName}`))) {
      console.warn(`Not a directory: events/${eventName}`);
      continue;
    }

    for (const file of readdirSync(toRelative(`../events/${eventName}`))) {
      if (!isFile(toRelative(`../events/${eventName}/${file}`))) {
        console.warn(`Not a file: events/${eventName}/${file}`);
        continue;
      }

      const func = (await import(toRelative(`../events/${eventName}/${file}`)))
        .default;
      try {
        client.on(eventName, (...args) => func(client, ...args));
        console.info(`Loaded events/${eventName}/${file}`);
      } catch (err: unknown) {
        console.warn(
          `Failed events/${eventName}/${file} ->`,
          (err as Error).stack || err,
        );
      }
    }
  }

  return;
};
