/**
 * @file commands/test.js
 * @description Implements `dx test` — runs the project's test suite.
 * Auto-detects the test runner (jest, vitest, mocha) from package.json
 * and streams output via execa.
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { execa } from 'execa';
import { newline, error, info } from '../utils/logger.js';

/**
 * Registers the `test` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('test')
    .description('Run the project test suite')
    .option('--watch', 'Run tests in watch mode')
    .option('--coverage', 'Collect code coverage')
    .option('--verbose', 'Show verbose test output')
    .action(async (options) => {
      newline();

      const pkgPath = resolve(process.cwd(), 'package.json');
      if (!existsSync(pkgPath)) {
        error('No package.json found in the current directory.');
        newline();
        return;
      }

      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

      if (!pkg.scripts?.test || pkg.scripts.test.includes('echo')) {
        error('No valid "test" script found in package.json.');
        info('Configure a test script to use this command.');
        newline();
        return;
      }

      const args = ['run', 'test'];
      const extraArgs = [];

      if (options.watch) extraArgs.push('--watch');
      if (options.coverage) extraArgs.push('--coverage');
      if (options.verbose) extraArgs.push('--verbose');
      if (extraArgs.length) args.push('--', ...extraArgs);

      console.log(chalk.bold.cyan('  🧪  Running tests...'));
      info(`Running: ${chalk.bold(`npm ${args.join(' ')}`)}`);
      newline();

      try {
        await execa('npm', args, {
          cwd: process.cwd(),
          stdio: 'inherit',
          env: { ...process.env, FORCE_COLOR: '1' },
        });
        newline();
        console.log(chalk.green.bold('  ✅  All tests passed!'));
      } catch (err) {
        newline();
        error(`Tests failed with exit code ${err.exitCode}`);
      }
      newline();
    });
}
