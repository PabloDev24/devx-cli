/**
 * @file commands/plugin.js
 * @description Implements `dx plugin install <name>` — installs a DevX plugin.
 * Plugins are npm packages prefixed with `devx-plugin-`.
 * Installs them globally and registers them in the local devx.yml.
 */

import chalk from 'chalk';
import { execa } from 'execa';
import ora from 'ora';
import { newline, error, success, info } from '../utils/logger.js';

/**
 * Registers the `plugin` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  const plugin = program
    .command('plugin')
    .description('Manage DevX plugins');

  plugin
    .command('install <name>')
    .description('Install a DevX plugin')
    .action(async (name) => {
      newline();
      console.log(chalk.bold.cyan(`  🔌  Installing plugin: ${chalk.white(name)}`));
      newline();

      // Normalize plugin name (add prefix if not present)
      const packageName = name.startsWith('devx-plugin-')
        ? name
        : `devx-plugin-${name}`;

      const spinner = ora({
        text: `Installing ${packageName}...`,
        color: 'cyan',
      }).start();

      try {
        await execa('npm', ['install', '-g', packageName]);
        spinner.succeed(chalk.green(`Plugin ${packageName} installed!`));
        newline();
        success(`Plugin installed: ${packageName}`);
        info('Restart DevX CLI to activate the plugin.');
      } catch (err) {
        spinner.fail(chalk.red(`Failed to install ${packageName}`));
        newline();
        error(err.message);
        info(`Make sure the package "${packageName}" exists on npm.`);
      }
      newline();
    });

  plugin
    .command('list')
    .description('List installed DevX plugins')
    .action(async () => {
      newline();
      console.log(chalk.bold.cyan('  🔌  Installed Plugins'));
      newline();
      info('Plugin registry coming soon. Build plugins with: devx-plugin-<name>');
      newline();
    });
}
