/**
 * @file core/cli.js
 * @description Main CLI entry point. Initializes Commander.js, displays the ASCII banner,
 * sets the version dynamically from package.json, loads all command modules,
 * handles process signals, and checks for updates.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import updateNotifier from 'update-notifier';
import { createRequire } from 'module';
import { loadCommands } from './commandLoader.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json');

/**
 * Prints the DevX CLI ASCII banner with PabloDev signature.
 */
function printBanner() {
  console.log('');
  console.log(chalk.cyan.bold('  ██████╗ ███████╗██╗   ██╗██╗  ██╗'));
  console.log(chalk.cyan.bold('  ██╔══██╗██╔════╝██║   ██║╚██╗██╔╝'));
  console.log(chalk.cyan.bold('  ██║  ██║█████╗  ██║   ██║ ╚███╔╝ '));
  console.log(chalk.cyan.bold('  ██║  ██║██╔══╝  ╚██╗ ██╔╝ ██╔██╗ '));
  console.log(chalk.cyan.bold('  ██████╔╝███████╗ ╚████╔╝ ██╔╝ ██╗'));
  console.log(chalk.cyan.bold('  ╚═════╝ ╚══════╝  ╚═══╝  ╚═╝  ╚═╝'));
  console.log('');
  console.log(chalk.gray(`  Developer Experience CLI — v${version}`));
  console.log(chalk.gray('  Professional scaffolding, AI-powered tooling'));
  console.log('');
  console.log('  ' + chalk.gray('Created by ') + chalk.white.bold('PabloDev') + chalk.gray(' ·') + chalk.cyan(' github.com/PabloDev'));
  console.log('');
}

/**
 * Main async function that boots the CLI.
 */
async function main() {
  // ── Signal & error handlers ───────────────────────────────
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n\n  Interrupted. Cleaning up...\n'));
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    process.exit(0);
  });

  process.on('uncaughtException', (err) => {
    console.error(chalk.red(`\n  Unexpected error: ${err.message}`));
    console.error(chalk.gray('  Run with DX_DEBUG=1 for full stack trace'));
    if (process.env.DX_DEBUG) console.error(err.stack);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    console.error(chalk.red(`\n  Unhandled rejection: ${reason}`));
    process.exit(1);
  });

  // ── Update notifier ───────────────────────────────────────
  const notifier = updateNotifier({ pkg: { name: 'devx-cli', version } });
  notifier.notify({ isGlobal: true });

  // ── Commander setup ───────────────────────────────────────
  const program = new Command();

  // Print banner only when user runs `dx` alone (no args) or `--help`
  const args = process.argv.slice(2);
  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    printBanner();
  }

  program
    .name('dx')
    .description(chalk.cyan('DevX CLI — Professional developer experience tooling'))
    .version(version, '-v, --version', 'Output the current version')
    .helpOption('-h, --help', 'Display help for command')
    .addHelpText(
      'after',
      `
${chalk.bold('Examples:')}
  ${chalk.cyan('dx new react my-app')}       Create a new React + Vite project
  ${chalk.cyan('dx new node-api my-api')}    Create a new Express API
  ${chalk.cyan('dx new fullstack my-app')}   Create a fullstack project
  ${chalk.cyan('dx run')}                    Start the development server
  ${chalk.cyan('dx build')}                  Build for production
  ${chalk.cyan('dx doctor')}                 Check your system environment
  ${chalk.cyan('dx ai analyze')}             Analyze project with AI
  ${chalk.cyan('dx task build')}             Run tasks from devx.yml
  ${chalk.cyan('dx menu')}                   Interactive command menu
`
    );

  // Dynamically load all command modules from commands/
  await loadCommands(program);

  // Parse arguments and execute
  await program.parseAsync(process.argv);

  // Show help if no command was provided
  if (args.length === 0) {
    program.help();
  }
}

main().catch((err) => {
  console.error(chalk.red(`\n  Fatal error: ${err.message}\n`));
  if (process.env.DX_DEBUG) console.error(err.stack);
  process.exit(1);
});
