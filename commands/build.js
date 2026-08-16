/**
 * @file commands/build.js
 * @description Implements `dx build` — runs the project's production build script.
 * Reads package.json, detects the build script, runs it via execa,
 * and displays a summary of the result.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { execa } from 'execa';
import ora from 'ora';
import { newline, error, success, info, divider } from '../utils/logger.js';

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
 * Registers the `build` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('build')
    .description('Build the project for production')
    .option('--verbose', 'Show full build output')
    .action(async (options) => {
      newline();

      const pkg = readPackageJson();
      if (!pkg) {
        error('No package.json found in the current directory.');
        newline();
        return;
      }

      if (!pkg.scripts?.build) {
        error('No "build" script found in package.json.');
        info('Add a "build" script to your package.json to use this command.');
        newline();
        return;
      }

      const startTime = Date.now();

      if (options.verbose) {
        console.log(chalk.bold.cyan(`  🏗️   Building for production...`));
        info(`Running: ${chalk.bold('npm run build')}`);
        newline();

        try {
          await execa('npm', ['run', 'build'], {
            cwd: process.cwd(),
            stdio: 'inherit',
          });
          const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
          newline();
          divider();
          success(`Build completed in ${elapsed}s`);
        } catch (err) {
          newline();
          error(`Build failed with exit code ${err.exitCode}`);
        }
      } else {
        const spinner = ora({
          text: chalk.cyan('Building for production...'),
          color: 'cyan',
        }).start();

        try {
          const result = await execa('npm', ['run', 'build'], {
            cwd: process.cwd(),
          });

          const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
          spinner.succeed(chalk.green(`Build complete in ${elapsed}s`));
          newline();

          divider();
          console.log(chalk.bold('  Build Summary'));
          divider();
          console.log(chalk.green(`  ✅  Status       Success`));
          console.log(chalk.dim(`  ⏱️   Duration     ${elapsed}s`));
          console.log(chalk.dim(`  📦  Output       dist/`));
          divider();
        } catch (err) {
          spinner.fail(chalk.red(`Build failed!`));
          newline();
          divider();
          console.log(chalk.bold('  Build Summary'));
          divider();
          console.log(chalk.red(`  ❌  Status       Failed`));
          if (err.stderr) {
            newline();
            console.log(chalk.dim(err.stderr.split('\n').slice(0, 10).map(l => `     ${l}`).join('\n')));
          }
          divider();
          info('Run with --verbose flag to see full output.');
        }
      }
      newline();
    });
}
