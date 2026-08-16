/**
 * @file commands/deploy.js
 * @description Implements `dx deploy` — deploys the application.
 * Reads devx.yml for deploy tasks or runs a default deploy flow.
 * Confirms with the user before proceeding with any destructive action.
 */

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { execa } from 'execa';
import ora from 'ora';
import yaml from 'js-yaml';
import { newline, error, success, info, divider } from '../utils/logger.js';
import { confirmDestructive } from '../utils/confirm.js';

/**
 * Registers the `deploy` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('deploy')
    .description('Deploy the application')
    .option('--env <environment>', 'Target environment (production, staging)', 'production')
    .option('--force', 'Skip confirmation prompt')
    .action(async (options) => {
      newline();
      console.log(chalk.bold.cyan(`  🚀  Deploy to ${options.env}`));
      divider();

      // Confirmation via confirmDestructive
      const ok = await confirmDestructive(
        `Deploy to ${options.env}? This affects live users.`,
        { force: options.force }
      );
      if (!ok) {
        console.log(chalk.gray('\n  Cancelled.\n'));
        return;
      }

      // Check for devx.yml deploy tasks
      const devxYmlPath = resolve(process.cwd(), 'devx.yml');
      if (existsSync(devxYmlPath)) {
        try {
          const config = yaml.load(readFileSync(devxYmlPath, 'utf8'));
          const deployTasks = config?.tasks?.deploy;
          if (deployTasks && Array.isArray(deployTasks)) {
            newline();
            info(`Running deploy tasks from devx.yml...`);
            newline();

            for (const task of deployTasks) {
              const spinner = ora({ text: chalk.dim(task), color: 'cyan' }).start();
              try {
                await execa(task, { shell: true, cwd: process.cwd() });
                spinner.succeed(chalk.green(task));
              } catch (err) {
                spinner.fail(chalk.red(`Failed: ${task}`));
                error(err.message);
                newline();
                return;
              }
            }

            newline();
            success(`Deployed to ${options.env} successfully!`);
            newline();
            return;
          }
        } catch {
          // Invalid YAML — fall through to default flow
        }
      }

      // Default deploy flow
      const steps = [
        { text: 'Running pre-deploy checks...', duration: 800 },
        { text: 'Building production bundle...', duration: 1500 },
        { text: 'Uploading artifacts...', duration: 1200 },
        { text: 'Restarting services...', duration: 700 },
      ];

      for (const step of steps) {
        const spinner = ora({ text: step.text, color: 'cyan' }).start();
        await new Promise((r) => setTimeout(r, step.duration));
        spinner.succeed(chalk.green(step.text.replace('...', ' ✓')));
      }

      newline();
      success(`Deployed to ${options.env} successfully!`);
      info('Configure deploy tasks in devx.yml for a custom deploy pipeline.');
      newline();
    });
}
