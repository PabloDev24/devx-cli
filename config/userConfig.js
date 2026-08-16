/**
 * @file config/userConfig.js
 * @description Global user configuration stored at ~/.devx/config.json.
 * Merges user overrides on top of project defaults.
 */

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { homedir } from 'os';
import fs from 'fs-extra';
import { defaults } from './defaults.js';

/** User-global config directory */
const USER_CONFIG_DIR = resolve(homedir(), '.devx');

/** User-global config file path */
const USER_CONFIG_FILE = resolve(USER_CONFIG_DIR, 'config.json');

/**
 * Reads the user's global config file.
 * @returns {object} Parsed user config or empty object if not found/invalid
 */
export function getUserConfig() {
  if (!existsSync(USER_CONFIG_FILE)) return {};
  try {
    return JSON.parse(readFileSync(USER_CONFIG_FILE, 'utf8'));
  } catch {
    return {};
  }
}

/**
 * Merges user config on top of defaults and returns the final config.
 * @returns {object} Merged configuration
 */
export function getConfig() {
  const userConfig = getUserConfig();
  return { ...defaults, ...userConfig };
}

/**
 * Sets a single configuration key in the user's global config.
 * @param {string} key - The key to set
 * @param {string} value - The value to assign
 */
export async function setUserConfig(key, value) {
  await fs.ensureDir(USER_CONFIG_DIR);
  const current = getUserConfig();
  current[key] = value;
  await fs.writeJson(USER_CONFIG_FILE, current, { spaces: 2 });
}
