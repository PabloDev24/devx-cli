/**
 * @file commands/doctor.js
 * @description Implements `dx doctor` — performs a comprehensive system health check.
 * Verifies Node.js version, npm, Git, Docker, Ollama, and devx.yml presence.
 */

import { execSync } from 'child_process';
import { existsSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import { divider, newline } from '../utils/logger.js';
import { defaults } from '../config/defaults.js';
import axios from 'axios';

/**
 * Safely executes a shell command and returns its stdout.
 * Returns null if the command fails.
 * @param {string} cmd - Shell command to run
 * @returns {string|null}
 */
function safeExec(cmd) {
  try {
    return execSync(cmd, { stdio: 'pipe' }).toString().trim();
  } catch {
    return null;
  }
}

/**
 * Checks if Ollama is running by hitting its local API endpoint.
 * @returns {Promise<boolean>}
 */
async function checkOllama() {
  try {
    await axios.get(`${defaults.ollamaBaseUrl}/api/tags`, { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Registers the `doctor` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('doctor')
    .description('Check your system environment and dependencies')
    .action(async () => {
      newline();
      console.log(chalk.bold.cyan('  DevX CLI — System Check'));
      divider();

      let issues = 0;

      // ── Node.js ─────────────────────────────────────────────
      const nodeRaw = safeExec('node --version');
      if (nodeRaw) {
        const nodeVersion = nodeRaw.replace('v', '');
        const major = parseInt(nodeVersion.split('.')[0], 10);
        if (major < defaults.minNodeVersion) {
          console.log(`  ${chalk.red('❌')}  ${chalk.bold('Node.js'.padEnd(14))} ${chalk.red(`v${nodeVersion} — requires v${defaults.minNodeVersion}+`)}`);
          issues++;
        } else {
          console.log(`  ${chalk.green('✅')}  ${chalk.bold('Node.js'.padEnd(14))} ${chalk.dim(`v${nodeVersion}`)}`);
        }
      } else {
        console.log(`  ${chalk.red('❌')}  ${chalk.bold('Node.js'.padEnd(14))} ${chalk.red('Not found')}`);
        issues++;
      }

      // ── npm ─────────────────────────────────────────────────
      const npmVersion = safeExec('npm --version');
      if (npmVersion) {
        console.log(`  ${chalk.green('✅')}  ${chalk.bold('npm'.padEnd(14))} ${chalk.dim(`v${npmVersion}`)}`);
      } else {
        console.log(`  ${chalk.red('❌')}  ${chalk.bold('npm'.padEnd(14))} ${chalk.red('Not found')}`);
        issues++;
      }

      // ── Git ─────────────────────────────────────────────────
      const gitVersion = safeExec('git --version');
      const gitUser = safeExec('git config --global user.name');
      const gitEmail = safeExec('git config --global user.email');

      if (gitVersion && gitUser && gitEmail) {
        console.log(`  ${chalk.green('✅')}  ${chalk.bold('Git'.padEnd(14))} ${chalk.dim(`Configured (${gitUser})`)}`);
      } else if (gitVersion) {
        console.log(`  ${chalk.yellow('⚠️ ')}  ${chalk.bold('Git'.padEnd(14))} ${chalk.yellow('Installed but user not configured — run: git config --global user.name')}`);
        issues++;
      } else {
        console.log(`  ${chalk.red('❌')}  ${chalk.bold('Git'.padEnd(14))} ${chalk.red('Not found')}`);
        issues++;
      }

      // ── Docker ──────────────────────────────────────────────
      const dockerVersion = safeExec('docker --version');
      const dockerRunning = safeExec('docker info');
      if (dockerVersion && dockerRunning) {
        const shortVer = dockerVersion.match(/[\d.]+/)?.[0] || dockerVersion;
        console.log(`  ${chalk.green('✅')}  ${chalk.bold('Docker'.padEnd(14))} ${chalk.dim(`Running (v${shortVer})`)}`);
      } else if (dockerVersion) {
        console.log(`  ${chalk.yellow('⚠️ ')}  ${chalk.bold('Docker'.padEnd(14))} ${chalk.yellow('Installed but daemon not running — run: docker desktop or sudo dockerd')}`);
        issues++;
      } else {
        console.log(`  ${chalk.yellow('⚠️ ')}  ${chalk.bold('Docker'.padEnd(14))} ${chalk.yellow('Not found — optional but recommended')}`);
      }

      // ── Ollama ──────────────────────────────────────────────
      const ollamaRunning = await checkOllama();
      if (ollamaRunning) {
        console.log(`  ${chalk.green('✅')}  ${chalk.bold('Ollama'.padEnd(14))} ${chalk.dim('Running at localhost:11434')}`);
      } else {
        console.log(`  ${chalk.yellow('⚠️ ')}  ${chalk.bold('Ollama'.padEnd(14))} ${chalk.yellow('Not running — start with: ollama serve')}`);
        issues++;
      }

      // ── devx.yml ────────────────────────────────────────────
      const devxYmlPath = resolve(process.cwd(), 'devx.yml');
      if (existsSync(devxYmlPath)) {
        console.log(`  ${chalk.green('✅')}  ${chalk.bold('devx.yml'.padEnd(14))} ${chalk.dim('Found in current directory')}`);
      } else {
        console.log(`  ${chalk.red('❌')}  ${chalk.bold('devx.yml'.padEnd(14))} ${chalk.red('Not found in current directory')}`);
        issues++;
      }

      // ── Summary ─────────────────────────────────────────────
      divider();
      if (issues === 0) {
        console.log(chalk.green.bold(`  ✨  All checks passed! Your environment is ready.`));
      } else {
        console.log(chalk.yellow(`  ${issues} issue${issues > 1 ? 's' : ''} found.`));
      }
      newline();
    });
}
