/**
 * @file config/defaults.js
 * @description Default configuration values for DevX CLI.
 * These are the base settings used before reading any project-level devx.yml.
 */

export const defaults = {
  /** Ollama API base URL for AI features */
  ollamaBaseUrl: 'http://localhost:11434',

  /** Primary AI model for code generation */
  aiModelPrimary: 'deepseek-coder',

  /** Fallback AI model if primary is unavailable */
  aiModelFallback: 'qwen2.5-coder',

  /** Directory used by devx-cli within a project */
  devxDir: '.devx',

  /** Filename for AI conversation history */
  aiHistoryFile: '.devx/ai-history.json',

  /** Default devx configuration filename */
  configFile: 'devx.yml',

  /** Node.js minimum required version */
  minNodeVersion: 18,
};
