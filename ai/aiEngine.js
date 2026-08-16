/**
 * @file ai/aiEngine.js
 * @description Core AI engine for DevX CLI.
 * Connects to a local Ollama instance with retry logic, sends prompts enriched
 * with project context (from glob patterns and devx.yml), streams responses
 * to the terminal, and saves conversation history.
 */

import { existsSync, readFileSync, readdirSync } from 'fs';
import { resolve, join } from 'path';
import { glob } from 'glob';
import axios from 'axios';
import fs from 'fs-extra';
import chalk from 'chalk';
import { defaults } from '../config/defaults.js';
import { error, info, warning } from '../utils/logger.js';
import { SYSTEM_PROMPTS } from './prompts/system.js';

/**
 * Reads contextual files from the current project to enrich AI prompts.
 * Uses glob patterns from devx.yml if available, with token-aware truncation.
 *
 * @param {object} opts - Options
 * @param {number} [opts.maxTokens=4000] - Approximate max token budget for context
 * @param {boolean} [opts.fromDevxYml=true] - Whether to read context_files from devx.yml
 * @returns {Promise<string>} A concatenated string of relevant file contents.
 */
async function gatherProjectContext(opts = {}) {
  const { maxTokens = 4000, fromDevxYml = true } = opts;
  const contextParts = [];
  let totalChars = 0;
  const MAX_CHARS = maxTokens * 4;

  // Read package.json
  const pkgPath = resolve(process.cwd(), 'package.json');
  if (existsSync(pkgPath)) {
    const content = readFileSync(pkgPath, 'utf8');
    contextParts.push(`=== package.json ===\n${content}`);
    totalChars += content.length;
  }

  // Determine context file patterns
  let contextFiles = ['src/**/*.{js,ts,jsx,tsx}', '*.config.*'];
  const devxPath = resolve(process.cwd(), 'devx.yml');
  if (fromDevxYml && existsSync(devxPath)) {
    const devxContent = readFileSync(devxPath, 'utf8');
    contextParts.push(`=== devx.yml ===\n${devxContent}`);
    const match = devxContent.match(/context_files:\s*([\s\S]*?)(?=\n\w|$)/);
    if (match) {
      contextFiles = match[1]
        .split('\n')
        .map((l) => l.replace(/^\s*-\s*/, '').trim())
        .filter(Boolean);
    }
  }

  // Glob for context files with token budget
  for (const pattern of contextFiles) {
    if (totalChars >= MAX_CHARS) break;
    const files = await glob(pattern, { cwd: process.cwd(), absolute: true });
    for (const file of files.slice(0, 10)) {
      if (totalChars >= MAX_CHARS) break;
      try {
        const content = readFileSync(file, 'utf8');
        const snippet = content.slice(0, 2000);
        contextParts.push(`=== ${file.replace(process.cwd(), '.')} ===\n${snippet}`);
        totalChars += snippet.length;
      } catch {
        // Skip unreadable files
      }
    }
  }

  return contextParts.join('\n\n');
}

/**
 * Retry wrapper with exponential backoff.
 * @param {Function} fn - Async function to retry
 * @param {number} [retries=3] - Max retry attempts
 * @param {number} [baseDelay=1000] - Initial delay in ms
 * @returns {Promise<any>} Result of fn()
 */
async function withRetry(fn, retries = 3, baseDelay = 1000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === retries) throw err;
      const delay = baseDelay * Math.pow(2, attempt - 1);
      warning(`Attempt ${attempt} failed. Retrying in ${delay / 1000}s...`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

/**
 * Appends a conversation entry to the AI history file.
 * @param {{ role: string, content: string }} entry
 */
async function appendHistory(entry) {
  const historyPath = resolve(process.cwd(), defaults.aiHistoryFile);
  await fs.ensureDir(resolve(process.cwd(), '.devx'));

  let history = [];
  if (existsSync(historyPath)) {
    try {
      history = JSON.parse(readFileSync(historyPath, 'utf8'));
    } catch {
      history = [];
    }
  }

  history.push({ ...entry, timestamp: new Date().toISOString() });

  // Cap history at 50 entries
  if (history.length > 50) history = history.slice(-50);

  await fs.writeFile(historyPath, JSON.stringify(history, null, 2), 'utf8');
}

/**
 * Sends a prompt to Ollama and streams the response to stdout.
 *
 * @param {string} prompt - The user prompt to send
 * @param {object} [opts] - Options
 * @param {string} [opts.model] - Model override
 * @param {boolean} [opts.includeContext] - Whether to include project context
 * @param {string} [opts.task] - AI task type for system prompt (analyze, endpoint, refactor, tests, document, auth)
 * @returns {Promise<string>} The full AI response text
 */
export async function askAI(prompt, { model, includeContext = true, task = 'analyze' } = {}) {
  const resolvedModel = model || defaults.aiModelPrimary;
  const systemPrompt = SYSTEM_PROMPTS[task] || SYSTEM_PROMPTS.analyze;

  // Build the full prompt with system prompt + context
  let fullPrompt = `${systemPrompt}\n\n`;

  if (includeContext) {
    const context = await gatherProjectContext();
    if (context) {
      fullPrompt += `Here is the project context:\n\n${context}\n\n---\n\n`;
    }
  }

  fullPrompt += prompt;

  // Save user prompt to history
  await appendHistory({ role: 'user', content: prompt });

  let response;
  try {
    response = await withRetry(() =>
      axios.post(
        `${defaults.ollamaBaseUrl}/api/generate`,
        {
          model: resolvedModel,
          prompt: fullPrompt,
          stream: true,
        },
        { responseType: 'stream', timeout: 120000 }
      )
    );
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ERR_NETWORK') {
      error('Ollama is not running.');
      info('Start Ollama with: ollama serve');
      info('Install Ollama from: https://ollama.ai');
      throw new Error('Ollama not available');
    }

    // Try fallback model
    warning(`Model "${resolvedModel}" not available, trying fallback: ${defaults.aiModelFallback}`);
    try {
      response = await withRetry(() =>
        axios.post(
          `${defaults.ollamaBaseUrl}/api/generate`,
          { model: defaults.aiModelFallback, prompt: fullPrompt, stream: true },
          { responseType: 'stream', timeout: 120000 }
        )
      );
    } catch (fallbackErr) {
      error('AI request failed with both primary and fallback models.');
      throw fallbackErr;
    }
  }

  // Stream response to stdout
  let fullResponse = '';

  process.stdout.write(chalk.cyan('\n  🤖  '));

  await new Promise((resolvePromise, reject) => {
    response.data.on('data', (chunk) => {
      try {
        const lines = chunk.toString().split('\n').filter(Boolean);
        for (const line of lines) {
          const parsed = JSON.parse(line);
          if (parsed.response) {
            process.stdout.write(chalk.white(parsed.response));
            fullResponse += parsed.response;
          }
          if (parsed.done) {
            process.stdout.write('\n');
          }
        }
      } catch {
        // non-JSON chunk, skip
      }
    });

    response.data.on('end', resolvePromise);
    response.data.on('error', reject);
  });

  // Save AI response to history
  await appendHistory({ role: 'assistant', content: fullResponse });

  return fullResponse;
}
