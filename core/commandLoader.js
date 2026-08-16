/**
 * @file core/commandLoader.js
 * @description Dynamically loads all command modules from the `commands/` directory
 * and registers them with the Commander.js program instance.
 * This enables a plugin-like architecture where adding a new file in `commands/`
 * automatically registers it without touching cli.js.
 */

import { readdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Loads all command files from the commands directory and registers them
 * with the given Commander program.
 *
 * @param {import('commander').Command} program - The root Commander program
 */
export async function loadCommands(program) {
  const commandsDir = resolve(__dirname, '../commands');

  let files;
  try {
    files = readdirSync(commandsDir).filter((f) => f.endsWith('.js'));
  } catch {
    // Commands directory may not exist during development; silently skip
    return;
  }

  for (const file of files) {
    const filePath = resolve(commandsDir, file);
    const module = await import(pathToFileURL(filePath).href);

    if (typeof module.register === 'function') {
      module.register(program);
    }
  }
}
