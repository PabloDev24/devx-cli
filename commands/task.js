/**
 * @file commands/task.js
 * @description Implements `dx task <name>` — runs named tasks defined in devx.yml.
 * Reads tasks from devx.yml in the current directory and executes each step
 * sequentially using execa with a spinner for each step.
 */

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { execa } from 'execa';
import ora from 'ora';
import yaml from 'js-yaml';
import { newline, error, success, info, divider } from '../utils/logger.js';

/**
 * Registers the `task` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('task <name>')
    .description('Run a named task defined in devx.yml')
    .option('--verbose', 'Show command output while running')
    .action(async (name, options) => {
      newline();

      const devxYmlPath = resolve(process.cwd(), 'devx.yml');
      if (!existsSync(devxYmlPath)) {
        error('No devx.yml found in the current directory.');
        info('Run dx init to create a devx.yml configuration.');
        newline();
        return;
      }

      let config;
      try {
        config = yaml.load(readFileSync(devxYmlPath, 'utf8'));
      } catch (e) {
        error(`Failed to parse devx.yml: ${e.message}`);
        newline();
        return;
      }

      const tasks = config?.tasks;
      if (!tasks || !tasks[name]) {
        error(`Task "${name}" not found in devx.yml.`);
        if (tasks) {
          const available = Object.keys(tasks).join(', ');
          info(`Available tasks: ${chalk.bold(available)}`);
        }
        newline();
        return;
      }

      const steps = tasks[name];
      if (!Array.isArray(steps) || steps.length === 0) {
        error(`Task "${name}" has no steps defined.`);
        newline();
        return;
      }

      console.log(chalk.bold.cyan(`  ⚡  Running task: ${chalk.white(name)}`));
      divider();

      const startTime = Date.now();

      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        const stepNum = `[${i + 1}/${steps.length}]`;

        if (options.verbose) {
          console.log(chalk.dim(`\n  ${stepNum} ${step}`));
          try {
            await execa(step, { shell: true, cwd: process.cwd(), stdio: 'inherit' });
            console.log(chalk.green(`  ✅  Done: ${step}`));
          } catch (err) {
            error(`Step failed: ${step}`);
            error(err.message);
            newline();
            process.exit(1);
          }
        } else {
          const spinner = ora({
            text: chalk.dim(`${stepNum} ${step}`),
            color: 'cyan',
          }).start();

          try {
            await execa(step, { shell: true, cwd: process.cwd() });
            spinner.succeed(chalk.green(`${stepNum} ${step}`));
          } catch (err) {
            spinner.fail(chalk.red(`${stepNum} ${step}`));
            newline();
            error(`Step failed: ${step}`);
            error(err.message);
            newline();
            process.exit(1);
          }
        }
      }

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      divider();
      success(`Task "${name}" completed in ${elapsed}s`);
      newline();
    });
}
