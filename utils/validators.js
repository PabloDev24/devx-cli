/**
 * @file utils/validators.js
 * @description Input validation functions used across DevX CLI commands.
 * All validators return `true` on success or a string error message on failure,
 * making them compatible with inquirer's `validate` option.
 */

/**
 * Validates a project name for safe directory creation.
 * @param {string} name - The project name to validate
 * @returns {true|string} True if valid, error message string if not
 */
export function validateProjectName(name) {
  if (!name || name.trim() === '') {
    return 'Project name cannot be empty';
  }
  if (!/^[a-z0-9-_]+$/.test(name)) {
    return 'Use only lowercase letters, numbers, hyphens, or underscores';
  }
  if (name.length > 64) {
    return 'Project name must be 64 characters or less';
  }
  const reserved = ['node_modules', '.devx', 'src', 'dist', 'build', 'public'];
  if (reserved.includes(name)) {
    return `"${name}" is a reserved name`;
  }
  return true;
}

/**
 * Validates a file path to prevent path traversal attacks.
 * @param {string} filePath - The file path to validate
 * @returns {true|string} True if valid, error message string if not
 */
export function validateFilePath(filePath) {
  if (!filePath) return 'File path cannot be empty';
  if (filePath.includes('..') || filePath.startsWith('/')) {
    return 'Invalid file path — path traversal not allowed';
  }
  return true;
}

/**
 * Validates a URL string.
 * @param {string} url - The URL to validate
 * @returns {true|string} True if valid, error message string if not
 */
export function validateUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return 'Must be a valid URL (e.g. http://localhost:11434)';
  }
}
