/**
 * @file utils/logger.js
 * @description Structured logging utility with file output.
 * Supports log levels via DX_LOG_LEVEL env var and debug mode via DX_DEBUG=1.
 * Writes all logs to .devx/logs/devx.log in the current project directory.
 */

import chalk from 'chalk';
import fs from 'fs-extra';
import { resolve } from 'path';

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT_LEVEL = LOG_LEVELS[process.env.DX_LOG_LEVEL] ?? LOG_LEVELS.info;
const DEBUG = process.env.DX_DEBUG === '1';

/**
 * Returns a formatted timestamp string.
 * @returns {string}
 */
function timestamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

/**
 * Appends a log line to .devx/logs/devx.log asynchronously.
 * Never interrupts CLI flow on failure.
 * @param {string} level - Log level
 * @param {string} message - Log message
 */
async function writeToFile(level, message) {
  try {
    const logDir = resolve(process.cwd(), '.devx', 'logs');
    await fs.ensureDir(logDir);
    const line = `[${timestamp()}] [${level.toUpperCase()}] ${message}\n`;
    await fs.appendFile(resolve(logDir, 'devx.log'), line);
  } catch { /* never interrupt CLI flow */ }
}

/**
 * Structured logger object with leveled output and file persistence.
 */
export const logger = {
  /** Debug message — only visible with DX_DEBUG=1 */
  debug:   (msg) => { if (DEBUG) console.log(chalk.gray(`  🔍 ${msg}`)); writeToFile('debug', msg); },
  /** Informational message */
  info:    (msg) => { if (CURRENT_LEVEL <= 1) console.log(chalk.blue(`  ℹ  ${msg}`)); writeToFile('info', msg); },
  /** Success message — always visible */
  success: (msg) => { console.log(chalk.green(`  ✅  ${msg}`)); writeToFile('info', msg); },
  /** Warning message */
  warning: (msg) => { if (CURRENT_LEVEL <= 2) console.log(chalk.yellow(`  ⚠️   ${msg}`)); writeToFile('warn', msg); },
  /** Error message — always visible */
  error:   (msg) => { console.error(chalk.red(`  ❌  ${msg}`)); writeToFile('error', msg); },
  /** Step/progress indicator */
  step:    (msg) => { console.log(chalk.cyan(`  →  ${msg}`)); },
  /** Print blank line */
  blank:   ()    => { console.log(''); },
};

// Named exports for backwards compatibility with existing code
export const { debug, info, success, warning, error, step } = logger;

// Legacy aliases used by existing commands
export const newline = logger.blank;
export const muted = (msg) => console.log(chalk.gray(`       ${msg}`));
export const divider = () => console.log(chalk.gray('  ──────────────────────────────────'));
export const header = (title) => {
  logger.blank();
  console.log(chalk.bold.cyan(`  ${title}`));
  divider();
};
export const statusLine = (key, value, status = 'ok') => {
  const icons = { ok: chalk.green('✅'), warn: chalk.yellow('⚠️ '), error: chalk.red('❌') };
  const icon = icons[status] || icons.ok;
  const paddedKey = key.padEnd(14);
  console.log(`  ${icon}  ${chalk.bold(paddedKey)} ${chalk.dim(value)}`);
};
