/**
 * @file utils/confirm.js
 * @description Confirmation helper for destructive actions.
 * Blocks in non-interactive mode unless --force is provided.
 */

import inquirer from 'inquirer';
import chalk from 'chalk';

/**
 * Prompts the user to confirm a destructive action.
 * Blocks in non-interactive (piped) mode unless force=true.
 *
 * @param {string} message - The question to ask the user
 * @param {object} opts - Options
 * @param {boolean} [opts.force=false] - If true, skip confirmation
 * @returns {Promise<boolean>} Whether the action was confirmed
 * @throws {Error} If running in non-interactive mode without --force
 */
export async function confirmDestructive(message, { force = false } = {}) {
  if (force) return true;

  if (!process.stdin.isTTY) {
    throw new Error(
      'Destructive action blocked in non-interactive mode. Use --force to override.'
    );
  }

  const { confirmed } = await inquirer.prompt([{
    type: 'confirm',
    name: 'confirmed',
    message: chalk.yellow(`⚠️  ${message}`),
    default: false,
  }]);

  return confirmed;
}
