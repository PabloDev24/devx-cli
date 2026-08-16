/**
 * @file commands/ai.js
 * @description Implements all `dx ai` subcommands:
 *   dx ai analyze         — Analyze the project and suggest improvements
 *   dx ai create-endpoint — Generate a REST endpoint
 *   dx ai refactor        — Refactor a file
 *   dx ai generate-tests  — Generate unit tests for a file
 *   dx ai document        — Generate JSDoc documentation
 *   dx ai generate-auth   — Generate a full auth system
 */

import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import ora from 'ora';
import { askAI } from '../ai/aiEngine.js';
import { newline, error, info, success, divider } from '../utils/logger.js';

/**
 * Helper: shows a spinner while setting up the AI request
 * @param {string} msg
 */
async function thinkingSpinner(msg = 'Thinking...') {
  const spinner = ora({ text: chalk.cyan(msg), color: 'cyan' }).start();
  // Small pause to show spinner before streaming starts
  await new Promise((r) => setTimeout(r, 600));
  spinner.stop();
}

/**
 * Registers the `ai` command and all its subcommands.
 * @param {import('commander').Command} program
 */
export function register(program) {
  const ai = program
    .command('ai')
    .description('AI-powered code generation and analysis (requires Ollama)');

  // ── dx ai analyze ──────────────────────────────────────────
  ai
    .command('analyze')
    .description('Analyze the project and suggest improvements')
    .action(async () => {
      newline();
      console.log(chalk.bold.cyan('  🤖  Analyzing project...'));
      newline();

      await thinkingSpinner('Reading project context...');

      try {
        await askAI(
          'Analyze this project thoroughly. Identify: 1) Architecture patterns used, 2) Potential improvements, 3) Security concerns, 4) Performance optimizations, 5) Missing best practices. Format your response with clear sections.',
          { includeContext: true, task: 'analyze' }
        );
      } catch {
        // Error already logged by askAI
      }
      newline();
    });

  // ── dx ai create-endpoint ──────────────────────────────────
  ai
    .command('create-endpoint')
    .description('Generate a REST API endpoint')
    .action(async () => {
      newline();

      const { method, path: routePath, description } = await inquirer.prompt([
        {
          type: 'list',
          name: 'method',
          message: 'HTTP Method:',
          choices: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        },
        {
          type: 'input',
          name: 'path',
          message: 'Route path:',
          default: '/api/resource',
        },
        {
          type: 'input',
          name: 'description',
          message: 'What should this endpoint do?',
          default: 'Return a list of items',
        },
      ]);

      newline();
      console.log(chalk.bold.cyan('  🤖  Generating endpoint...'));

      await thinkingSpinner('Generating...');

      try {
        await askAI(
          `Generate a production-ready ${method} ${routePath} REST endpoint for an Express.js application. 
The endpoint should: ${description}
Include: route handler, input validation, error handling, JSDoc comments.
Format as a complete, ready-to-use code file.`,
          { includeContext: true, task: 'endpoint' }
        );
      } catch {
        // Error already logged
      }
      newline();
    });

  // ── dx ai refactor ─────────────────────────────────────────
  ai
    .command('refactor <file>')
    .description('Refactor a source file using AI')
    .action(async (file) => {
      newline();

      const filePath = resolve(process.cwd(), file);
      if (!existsSync(filePath)) {
        error(`File not found: ${file}`);
        newline();
        return;
      }

      const content = readFileSync(filePath, 'utf8');
      console.log(chalk.bold.cyan(`  🤖  Refactoring ${file}...`));

      await thinkingSpinner('Analyzing code...');

      try {
        await askAI(
          `Refactor the following code to improve: readability, performance, maintainability, error handling. 
Apply SOLID principles and modern JavaScript/TypeScript best practices.
Provide the complete refactored file with comments explaining each change.

=== ${file} ===
${content}`,
          { includeContext: false, task: 'refactor' }
        );
      } catch {
        // Error already logged
      }
      newline();
    });

  // ── dx ai generate-tests ───────────────────────────────────
  ai
    .command('generate-tests <file>')
    .description('Generate unit tests for a source file')
    .action(async (file) => {
      newline();

      const filePath = resolve(process.cwd(), file);
      if (!existsSync(filePath)) {
        error(`File not found: ${file}`);
        newline();
        return;
      }

      const content = readFileSync(filePath, 'utf8');
      console.log(chalk.bold.cyan(`  🤖  Generating tests for ${file}...`));

      await thinkingSpinner('Generating tests...');

      try {
        await askAI(
          `Generate comprehensive unit tests for the following code.
Use Jest or Vitest. Include: happy paths, edge cases, error cases, mocks for dependencies.
Tests should have clear descriptions and follow AAA pattern (Arrange, Act, Assert).

=== ${file} ===
${content}`,
          { includeContext: false, task: 'tests' }
        );
      } catch {
        // Error already logged
      }
      newline();
    });

  // ── dx ai document ─────────────────────────────────────────
  ai
    .command('document <file>')
    .description('Generate JSDoc documentation for a source file')
    .action(async (file) => {
      newline();

      const filePath = resolve(process.cwd(), file);
      if (!existsSync(filePath)) {
        error(`File not found: ${file}`);
        newline();
        return;
      }

      const content = readFileSync(filePath, 'utf8');
      console.log(chalk.bold.cyan(`  🤖  Generating documentation for ${file}...`));

      await thinkingSpinner('Documenting...');

      try {
        await askAI(
          `Add complete JSDoc documentation to the following code.
Include: @file header, @description for each function/class, @param with types, @returns, @throws, @example blocks.
Return the complete file with all documentation added.

=== ${file} ===
${content}`,
          { includeContext: false, task: 'document' }
        );
      } catch {
        // Error already logged
      }
      newline();
    });

  // ── dx ai generate-auth ────────────────────────────────────
  ai
    .command('generate-auth')
    .description('Generate a complete authentication system')
    .action(async () => {
      newline();

      const { authType, includeRefresh } = await inquirer.prompt([
        {
          type: 'list',
          name: 'authType',
          message: 'Authentication type:',
          choices: ['JWT (stateless)', 'Session-based', 'OAuth2 (with Google)', 'API Keys'],
        },
        {
          type: 'confirm',
          name: 'includeRefresh',
          message: 'Include refresh token support?',
          default: true,
        },
      ]);

      newline();
      console.log(chalk.bold.cyan('  🤖  Generating authentication system...'));

      await thinkingSpinner('Generating auth...');

      try {
        await askAI(
          `Generate a complete, production-ready authentication system for an Express.js application.
Auth type: ${authType}
Include refresh tokens: ${includeRefresh}

Generate: 
1. auth middleware
2. auth routes (register, login, logout, refresh)
3. user model schema
4. password hashing (bcrypt)
5. token management
6. input validation

Format as separate files with clear filenames.`,
          { includeContext: true, task: 'auth' }
        );
      } catch {
        // Error already logged
      }
      newline();
    });
}
