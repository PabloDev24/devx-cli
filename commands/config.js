/**
 * @file commands/config.js
 * @description Implements `dx config` subcommands:
 *   dx config set <key> <value>  — Set a configuration value
 *   dx config get [key]          — Get one or all config values
 *   dx config reset              — Reset all config to defaults
 */

import { getUserConfig, setUserConfig } from '../config/userConfig.js';
import fs from 'fs-extra';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { resolve } from 'path';
import { homedir } from 'os';

const USER_CONFIG_FILE = resolve(homedir(), '.devx', 'config.json');

/**
 * Registers the `config` command and its subcommands.
 * @param {import('commander').Command} program
 */
export function register(program) {
  const config = program
    .command('config')
    .description('Manage DevX CLI global configuration');

  config
    .command('set <key> <value>')
    .description('Set a configuration value')
    .action(async (key, value) => {
      await setUserConfig(key, value);
      console.log(chalk.green(`\n  ✅  ${key} set to "${value}"\n`));
    });

  config
    .command('get [key]')
    .description('Get one or all config values')
    .action((key) => {
      const cfg = getUserConfig();
      if (key) {
        console.log(chalk.cyan(`\n  ${key}: `) + (cfg[key] ?? chalk.gray('(not set)')) + '\n');
      } else {
        console.log(chalk.bold('\n  DevX Config (~/.devx/config.json)\n'));
        if (Object.keys(cfg).length === 0) {
          console.log(chalk.gray('  No custom config. Using defaults.\n'));
        } else {
          Object.entries(cfg).forEach(([k, v]) => {
            console.log(`  ${chalk.cyan(k)}: ${v}`);
          });
          console.log('');
        }
      }
    });

  config
    .command('reset')
    .description('Reset all config to defaults')
    .action(async () => {
      const { confirmed } = await inquirer.prompt([{
        type: 'confirm',
        name: 'confirmed',
        message: 'Reset all DevX config to defaults?',
        default: false,
      }]);
      if (confirmed) {
        await fs.remove(USER_CONFIG_FILE);
        console.log(chalk.green('\n  ✅  Config reset to defaults\n'));
      } else {
        console.log(chalk.gray('\n  Cancelled.\n'));
      }
    });
}
