/**
 * @file commands/run.js
 * @description Implements `dx run` — starts the project's development server.
 * Reads package.json to detect the project type and runs the appropriate dev script
 * via execa in streaming mode so output is piped directly to the terminal.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { execa } from 'execa';
import { newline, error, info } from '../utils/logger.js';

/**
 * Reads and parses the package.json in the current working directory.
 * @returns {object|null}
 */
function readPackageJson() {
  const pkgPath = resolve(process.cwd(), 'package.json');
  if (!existsSync(pkgPath)) return null;
  try {
    return JSON.parse(readFileSync(pkgPath, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Determines which dev script to run based on package.json scripts.
 * @param {object} scripts - The scripts object from package.json
 * @returns {{ manager: string, script: string }}
 */
function detectDevScript(scripts = {}) {
  if (scripts.dev) return { manager: 'npm', script: 'dev' };
  if (scripts.start) return { manager: 'npm', script: 'start' };
  if (scripts.serve) return { manager: 'npm', script: 'serve' };
  return null;
}

/**
 * Registers the `run` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('run')
    .description('Start the development server')
    .option('--port <port>', 'Override the dev server port')
    .option('--verbose', 'Show detailed output')
    .action(async (options) => {
      newline();

      const pkg = readPackageJson();
      if (!pkg) {
        error('No package.json found in the current directory.');
        info('Make sure you are inside a project folder.');
        newline();
        return;
      }

      const detected = detectDevScript(pkg.scripts);
      if (!detected) {
        error('No dev/start script found in package.json.');
        info('Add a "dev" or "start" script to your package.json.');
        newline();
        return;
      }

      const { manager, script } = detected;

      console.log(chalk.bold.cyan(`  🚀  Starting development server...`));
      info(`Running: ${chalk.bold(`${manager} run ${script}`)}`);
      newline();

      const args = ['run', script];
      if (options.port) {
        args.push('--', '--port', options.port);
      }

      try {
        const proc = execa(manager, args, {
          cwd: process.cwd(),
          stdio: 'inherit',
          env: { ...process.env, FORCE_COLOR: '1' },
        });

        await proc;
      } catch (err) {
        if (err.exitCode !== undefined) {
          error(`Dev server exited with code ${err.exitCode}`);
        } else if (err.isCanceled) {
          // User pressed Ctrl+C — normal exit
          newline();
          console.log(chalk.gray('  Server stopped.'));
        } else {
          error(err.message);
        }
      }
      newline();
    });
}
