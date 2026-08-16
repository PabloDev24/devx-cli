/**
 * @file commands/init.js
 * @description Implements `dx init` — initializes DevX tooling in an existing project.
 * Creates a devx.yml configuration file and .devx/ directory in the current folder.
 */

import { existsSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import fs from 'fs-extra';
import { newline, success, warning, info, divider } from '../utils/logger.js';

const DEFAULT_DEVX_YML = `project:
  name: my-application
  type: fullstack

tasks:
  build:
    - npm install
    - npm run build
  test:
    - npm run test
  deploy:
    - echo "Add deploy steps here"

ai:
  model: deepseek-coder
  context_files:
    - src/
    - package.json
`;

/**
 * Registers the `init` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('init')
    .description('Initialize DevX in an existing project')
    .option('--force', 'Overwrite existing devx.yml')
    .action(async (options) => {
      newline();
      console.log(chalk.bold.cyan('  ⚙️   Initializing DevX CLI...'));
      divider();

      const devxYmlPath = resolve(process.cwd(), 'devx.yml');
      const devxDir = resolve(process.cwd(), '.devx');

      // Check if already initialized
      if (existsSync(devxYmlPath) && !options.force) {
        warning('devx.yml already exists. Use --force to overwrite.');
        newline();
        return;
      }

      const { projectName, projectType } = await inquirer.prompt([
        {
          type: 'input',
          name: 'projectName',
          message: 'Project name:',
          default: process.cwd().split(/[\\/]/).pop(),
        },
        {
          type: 'list',
          name: 'projectType',
          message: 'Project type:',
          choices: ['react', 'node-api', 'fullstack', 'other'],
        },
      ]);

      const content = DEFAULT_DEVX_YML
        .replace('my-application', projectName)
        .replace('type: fullstack', `type: ${projectType}`);

      await fs.ensureDir(devxDir);
      await fs.writeFile(devxYmlPath, content, 'utf8');
      await fs.writeFile(resolve(devxDir, 'ai-history.json'), '[]', 'utf8');

      newline();
      success(`devx.yml created`);
      success(`.devx/ directory initialized`);
      newline();
      info('Next steps:');
      console.log(chalk.dim('    Edit devx.yml to configure your tasks'));
      console.log(chalk.dim('    Run dx doctor to verify your environment'));
      newline();
    });
}
