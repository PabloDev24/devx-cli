/**
 * @file utils/spinner.js
 * @description Helper wrappers around the `ora` spinner library.
 * Provides a simple API to create, succeed, fail, and wrap async tasks in a spinner.
 */

import ora from 'ora';

/**
 * Creates and starts an ora spinner
 * @param {string} text - The text to display alongside the spinner
 * @returns {import('ora').Ora} The spinner instance
 */
export const startSpinner = (text) => {
  return ora({ text, color: 'cyan' }).start();
};

/**
 * Wraps an async function with a spinner indicator.
 * Shows spinner while the async task runs, then succeeds or fails.
 *
 * @param {string} text - The loading message
 * @param {Function} fn - Async function to execute
 * @param {string} [successMsg] - Message on success (defaults to `text`)
 * @returns {Promise<any>} Result of fn()
 */
export const withSpinner = async (text, fn, successMsg) => {
  const spinner = ora({ text, color: 'cyan' }).start();
  try {
    const result = await fn();
    spinner.succeed(successMsg || text);
    return result;
  } catch (err) {
    spinner.fail(`Failed: ${err.message}`);
    throw err;
  }
};
