/**
 * @file commands/menu.js
 * @description Implements `dx menu` — an interactive command launcher.
 * Great for new users to discover available commands visually.
 */

import inquirer from 'inquirer';
import chalk from 'chalk';
import { execa } from 'execa';
import { fileURLToPath } from 'url';
import { resolve, dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dxBin = resolve(__dirname, '..', 'bin', 'dx');

const MENU_OPTIONS = [
  { name: '🆕  Create new project          (dx new)', value: ['new'] },
  { name: '▶️   Start dev server             (dx run)', value: ['run'] },
  { name: '🏗️   Build for production         (dx build)', value: ['build'] },
  { name: '🧪  Run tests                    (dx test)', value: ['test'] },
  { name: '🤖  AI: analyze project          (dx ai analyze)', value: ['ai', 'analyze'] },
  { name: '🤖  AI: generate endpoint        (dx ai create-endpoint)', value: ['ai', 'create-endpoint'] },
  { name: '🤖  AI: generate auth system     (dx ai generate-auth)', value: ['ai', 'generate-auth'] },
  { name: '🐋  Docker: init                 (dx docker init)', value: ['docker', 'init'] },
  { name: '🩺  System diagnostics           (dx doctor)', value: ['doctor'] },
  { name: '⚙️   DevX config                  (dx config get)', value: ['config', 'get'] },
  new inquirer.Separator(),
  { name: chalk.gray('Exit'), value: null },
];

/**
 * Registers the `menu` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('menu')
    .description('Interactive command menu — great for new users')
    .action(async () => {
      console.log('');
      const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: chalk.cyan('What do you want to do?'),
        choices: MENU_OPTIONS,
        pageSize: 12,
      }]);
      if (!action) return;
      await execa('node', [dxBin, ...action], { stdio: 'inherit' });
    });
}
