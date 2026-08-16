/**
 * @file commands/new.js
 * @description Implements `dx new` and `dx new <template> <name>`.
 * Creates a new project using interactive prompts (inquirer),
 * file scaffolding (fs-extra), and dependency installation (execa + ora).
 *
 * Supported templates:
 *   - react     → React + Vite + Tailwind
 *   - node-api  → Express + dotenv + Jest
 *   - fullstack → Frontend + Backend + Docker + devx.yml
 */

import { resolve } from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import fs from 'fs-extra';
import { execa } from 'execa';
import ora from 'ora';
import cliProgress from 'cli-progress';
import { newline, error, success, info, divider, step } from '../utils/logger.js';
import { validateProjectName } from '../utils/validators.js';

/**
 * Installs npm dependencies with a progress bar.
 * @param {string} projectPath - Path to install dependencies in
 * @param {string} label - Label for the progress bar
 */
async function installDependencies(projectPath, label = '') {
  const bar = new cliProgress.SingleBar({
    format: '  Installing |' + chalk.cyan('{bar}') + '| {percentage}% | {pkg}',
    barCompleteChar: '█',
    barIncompleteChar: '░',
    hideCursor: true,
  });

  bar.start(100, 0, { pkg: label || 'starting...' });

  const proc = execa('npm', ['install'], { cwd: projectPath });
  let progress = 0;

  proc.stderr?.on('data', (chunk) => {
    const line = chunk.toString();
    if (line.includes('added') || line.includes('npm')) {
      progress = Math.min(progress + 10, 95);
      const pkg = line.match(/added (\S+)/)?.[1] || '';
      bar.update(progress, { pkg: pkg || label });
    }
  });

  // Increment progress over time as fallback
  const ticker = setInterval(() => {
    if (progress < 90) {
      progress += 5;
      bar.update(progress);
    }
  }, 1500);

  await proc;
  clearInterval(ticker);
  bar.update(100, { pkg: 'done!' });
  bar.stop();
}

/**
 * Prints a styled success panel after project creation.
 * @param {string} name - Project name
 * @param {string} type - Template type
 * @param {number} durationMs - Time taken in ms
 */
function printSuccessPanel(name, type, durationMs) {
  const secs = (durationMs / 1000).toFixed(1);
  console.log('');
  console.log(chalk.green('  ╔══════════════════════════════════════════╗'));
  console.log(chalk.green('  ║') + chalk.white.bold(`  ✅  Project "${name}" created!`.padEnd(42)) + chalk.green('║'));
  console.log(chalk.green('  ║') + chalk.gray(`     Type: ${type.padEnd(12)} · Time: ${secs}s`.padEnd(42)) + chalk.green('║'));
  console.log(chalk.green('  ╠══════════════════════════════════════════╣'));
  console.log(chalk.green('  ║') + chalk.bold('  Next steps:'.padEnd(42)) + chalk.green('║'));
  console.log(chalk.green('  ║') + chalk.cyan(`    cd ${name}`).padEnd(42) + chalk.green('║'));
  console.log(chalk.green('  ║') + chalk.cyan('    dx run').padEnd(42) + chalk.green('║'));
  console.log(chalk.green('  ║') + chalk.cyan('    dx ai analyze').padEnd(42) + chalk.green('║'));
  console.log(chalk.green('  ╚══════════════════════════════════════════╝'));
  console.log('');
}

// ─────────────────────────────────────────────────────────────────────────────
// TEMPLATE CONTENT GENERATORS
// ─────────────────────────────────────────────────────────────────────────────

function reactPackageJson(name) {
  return JSON.stringify({
    name,
    version: '0.1.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
      test: 'vitest',
    },
    dependencies: {
      react: '^18.2.0',
      'react-dom': '^18.2.0',
    },
    devDependencies: {
      '@types/react': '^18.2.0',
      '@types/react-dom': '^18.2.0',
      '@vitejs/plugin-react': '^4.0.0',
      autoprefixer: '^10.4.0',
      postcss: '^8.4.0',
      tailwindcss: '^3.4.0',
      vite: '^5.0.0',
      vitest: '^1.0.0',
    },
  }, null, 2);
}

function reactViteConfig() {
  return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true,
  },
});
`;
}

function reactTailwindConfig() {
  return `/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
`;
}

function reactPostcssConfig() {
  return `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;
}

function reactIndexHtml(name) {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;
}

function reactMainJsx() {
  return `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;
}

function reactIndexCss() {
  return `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  margin: 0;
  min-height: 100vh;
  background: #0f172a;
  color: #f8fafc;
  font-family: 'Inter', system-ui, sans-serif;
}
`;
}

function reactAppJsx(name) {
  return `import { useState } from 'react';

/**
 * Root application component
 * Generated by DevX CLI
 */
function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent mb-4">
          ${name}
        </h1>
        <p className="text-slate-400 text-lg">
          Built with React + Vite + Tailwind CSS — powered by DevX CLI
        </p>
      </div>

      <div className="bg-slate-800 rounded-2xl p-8 flex flex-col items-center gap-4 shadow-xl">
        <p className="text-slate-300">Count: <span className="text-cyan-400 font-bold text-xl">{count}</span></p>
        <button
          onClick={() => setCount((c) => c + 1)}
          className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 text-white font-semibold rounded-xl transition-colors"
        >
          Increment
        </button>
      </div>

      <p className="text-slate-500 text-sm">
        Edit <code className="text-cyan-400">src/App.jsx</code> to get started
      </p>
    </div>
  );
}

export default App;
`;
}

function nodeApiPackageJson(name) {
  return JSON.stringify({
    name,
    version: '1.0.0',
    description: `${name} — Node.js API`,
    type: 'module',
    main: 'src/index.js',
    scripts: {
      dev: 'node --watch src/index.js',
      start: 'node src/index.js',
      test: 'jest --experimental-vm-modules',
    },
    dependencies: {
      express: '^4.18.2',
      dotenv: '^16.4.0',
      cors: '^2.8.5',
      helmet: '^7.1.0',
      morgan: '^1.10.0',
    },
    devDependencies: {
      jest: '^29.7.0',
      supertest: '^6.3.4',
    },
  }, null, 2);
}

function nodeApiIndexJs(name) {
  return `/**
 * @file src/index.js
 * @description Entry point for ${name} Express API
 * Generated by DevX CLI
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { router } from './routes/index.js';

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Routes ───────────────────────────────────────────────────
app.use('/api', router);

// ── Health Check ─────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// ── 404 Handler ──────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error Handler ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// ── Start Server ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(\`🚀  ${name} running on http://localhost:\${PORT}\`);
});

export default app;
`;
}

function nodeApiRouterJs() {
  return `/**
 * @file src/routes/index.js
 * @description Main router — aggregates all API routes
 */

import { Router } from 'express';

export const router = Router();

// Example route
router.get('/hello', (req, res) => {
  res.json({ message: 'Hello from DevX CLI!' });
});
`;
}

function nodeApiEnvExample() {
  return `# Application
PORT=3000
NODE_ENV=development

# Database (example)
DATABASE_URL=postgresql://user:password@localhost:5432/mydb

# Auth
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
`;
}

function nodeApiReadme(name) {
  return `# ${name}

Node.js REST API generated by **DevX CLI**.

## Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Validation**: Built-in
- **Testing**: Jest + Supertest

## Getting Started

\`\`\`bash
cp .env.example .env
npm install
npm run dev
\`\`\`

## API Endpoints

| Method | Route         | Description        |
|--------|---------------|--------------------|
| GET    | /health       | Health check       |
| GET    | /api/hello    | Example endpoint   |

## Commands

\`\`\`bash
dx run      # Start dev server
dx build    # Build for production
dx test     # Run tests
dx doctor   # Check environment
\`\`\`
`;
}

function fullstackDevxYml(name) {
  return `project:
  name: ${name}
  type: fullstack

tasks:
  build:
    - cd frontend && npm install && npm run build
    - cd backend && npm install
  test:
    - cd frontend && npm run test
    - cd backend && npm run test
  deploy:
    - dx docker run -d
    - echo "✅ ${name} deployed"

ai:
  model: deepseek-coder
  context_files:
    - frontend/src/
    - backend/src/
    - frontend/package.json
    - backend/package.json
`;
}

function fullstackDockerCompose(name) {
  return `# Generated by DevX CLI for ${name}
version: '3.8'

services:
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    environment:
      - VITE_API_URL=http://localhost:4000
    depends_on:
      - backend

  backend:
    build: ./backend
    ports:
      - "4000:4000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:password@db:5432/${name.replace(/-/g, '_')}
    depends_on:
      - db

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: ${name.replace(/-/g, '_')}
      POSTGRES_USER: user
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./database/schema.sql:/docker-entrypoint-initdb.d/schema.sql

volumes:
  postgres_data:
`;
}

function fullstackDockerfile() {
  return `FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 4000
CMD ["node", "src/index.js"]
`;
}

function fullstackSchema() {
  return `-- Database schema generated by DevX CLI
-- Run with: psql -U user -d mydb -f schema.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  token VARCHAR(512) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
`;
}

const GITIGNORE = `node_modules/
dist/
.env
.env.local
.devx/
*.log
.DS_Store
coverage/
`;

// ─────────────────────────────────────────────────────────────────────────────
// SCAFFOLD FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Scaffolds a React + Vite + Tailwind project.
 * @param {string} projectPath - Absolute path to the target directory
 * @param {string} name - Project name
 */
async function scaffoldReact(projectPath, name) {
  await fs.ensureDir(`${projectPath}/src/components`);
  await fs.ensureDir(`${projectPath}/public`);

  await fs.writeFile(`${projectPath}/package.json`, reactPackageJson(name));
  await fs.writeFile(`${projectPath}/vite.config.js`, reactViteConfig());
  await fs.writeFile(`${projectPath}/tailwind.config.js`, reactTailwindConfig());
  await fs.writeFile(`${projectPath}/postcss.config.js`, reactPostcssConfig());
  await fs.writeFile(`${projectPath}/index.html`, reactIndexHtml(name));
  await fs.writeFile(`${projectPath}/src/main.jsx`, reactMainJsx());
  await fs.writeFile(`${projectPath}/src/index.css`, reactIndexCss());
  await fs.writeFile(`${projectPath}/src/App.jsx`, reactAppJsx(name));
  await fs.writeFile(`${projectPath}/.gitignore`, GITIGNORE);
  await fs.writeFile(`${projectPath}/README.md`, `# ${name}\n\nReact + Vite + Tailwind project — generated by DevX CLI.\n\n## Start\n\`\`\`bash\ndx run\n\`\`\`\n`);
}

/**
 * Scaffolds a Node.js Express API project.
 * @param {string} projectPath - Absolute path to the target directory
 * @param {string} name - Project name
 */
async function scaffoldNodeApi(projectPath, name) {
  await fs.ensureDir(`${projectPath}/src/routes`);
  await fs.ensureDir(`${projectPath}/src/controllers`);
  await fs.ensureDir(`${projectPath}/src/middleware`);
  await fs.ensureDir(`${projectPath}/src/config`);
  await fs.ensureDir(`${projectPath}/tests`);

  await fs.writeFile(`${projectPath}/package.json`, nodeApiPackageJson(name));
  await fs.writeFile(`${projectPath}/src/index.js`, nodeApiIndexJs(name));
  await fs.writeFile(`${projectPath}/src/routes/index.js`, nodeApiRouterJs());
  await fs.writeFile(`${projectPath}/.env.example`, nodeApiEnvExample());
  await fs.writeFile(`${projectPath}/.gitignore`, GITIGNORE);
  await fs.writeFile(`${projectPath}/README.md`, nodeApiReadme(name));
}

/**
 * Scaffolds a full-stack project with frontend, backend, database, and Docker.
 * @param {string} projectPath - Absolute path to the target directory
 * @param {string} name - Project name
 */
async function scaffoldFullstack(projectPath, name) {
  // Scaffold subdirectories
  await Promise.all([
    scaffoldReact(`${projectPath}/frontend`, `${name}-frontend`),
    scaffoldNodeApi(`${projectPath}/backend`, `${name}-backend`),
    fs.ensureDir(`${projectPath}/database`),
    fs.ensureDir(`${projectPath}/docker`),
    fs.ensureDir(`${projectPath}/tests`),
  ]);

  // Update frontend package.json with correct name
  await fs.writeFile(`${projectPath}/frontend/package.json`, reactPackageJson(`${name}-frontend`));

  // Docker files
  await fs.writeFile(`${projectPath}/docker/docker-compose.yml`, fullstackDockerCompose(name));
  await fs.writeFile(`${projectPath}/docker/Dockerfile`, fullstackDockerfile());

  // Database schema
  await fs.writeFile(`${projectPath}/database/schema.sql`, fullstackSchema());

  // DevX config
  await fs.writeFile(`${projectPath}/devx.yml`, fullstackDevxYml(name));

  // Root README
  await fs.writeFile(`${projectPath}/README.md`, `# ${name}\n\nFullstack project generated by DevX CLI.\n\n## Structure\n- \`frontend/\` — React + Vite + Tailwind\n- \`backend/\` — Node.js Express API\n- \`database/\` — SQL schema\n- \`docker/\` — Dockerfile + docker-compose\n\n## Start\n\`\`\`bash\ndx task build\ndx docker run\n\`\`\`\n`);
}

// ─────────────────────────────────────────────────────────────────────────────
// COMMAND REGISTRATION
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Registers the `new` command with the Commander program.
 * @param {import('commander').Command} program
 */
export function register(program) {
  program
    .command('new [template] [name]')
    .description('Create a new project (interactive or inline)')
    .option('--no-install', 'Skip npm install')
    .action(async (templateArg, nameArg, options) => {
      const startTime = Date.now();
      newline();
      console.log(chalk.bold.cyan('  🚀  DevX CLI — New Project'));
      divider();

      // ── Interactive prompts if not provided ─────────────────
      let template = templateArg;
      let name = nameArg;

      if (!template || !name) {
        const answers = await inquirer.prompt([
          !name && {
            type: 'input',
            name: 'name',
            message: 'Project name:',
            default: 'my-app',
            validate: validateProjectName,
          },
          !template && {
            type: 'list',
            name: 'template',
            message: 'Choose a template:',
            choices: [
              { name: '⚛️   React + Vite + Tailwind', value: 'react' },
              { name: '🟢  Node.js API (Express)', value: 'node-api' },
              { name: '🌐  Fullstack (React + Node + Docker)', value: 'fullstack' },
            ],
          },
        ].filter(Boolean));

        if (!name) name = answers.name;
        if (!template) template = answers.template;
      }

      const projectPath = resolve(process.cwd(), name);

      // Check if directory already exists
      if (await fs.pathExists(projectPath)) {
        const { overwrite } = await inquirer.prompt([{
          type: 'confirm',
          name: 'overwrite',
          message: chalk.yellow(`Directory "${name}" already exists. Overwrite?`),
          default: false,
        }]);
        if (!overwrite) {
          info('Aborted.');
          newline();
          return;
        }
        await fs.remove(projectPath);
      }

      newline();
      console.log(`  ${chalk.bold('✔')}  ${chalk.dim('Project name:')} ${chalk.cyan(name)}`);
      console.log(`  ${chalk.bold('✔')}  ${chalk.dim('Template:')} ${chalk.cyan(template)}`);
      newline();

      // ── Scaffold ────────────────────────────────────────────
      const scaffoldSpinner = ora({ text: chalk.dim('Creating project structure...'), color: 'cyan' }).start();

      try {
        switch (template) {
          case 'react':
            await scaffoldReact(projectPath, name);
            break;
          case 'node-api':
            await scaffoldNodeApi(projectPath, name);
            break;
          case 'fullstack':
            await scaffoldFullstack(projectPath, name);
            break;
          default:
            scaffoldSpinner.fail(`Unknown template: "${template}"`);
            info('Available: react, node-api, fullstack');
            return;
        }
        scaffoldSpinner.succeed(chalk.green('Project structure created'));
      } catch (err) {
        scaffoldSpinner.fail('Failed to create project structure');
        error(err.message);
        newline();
        return;
      }

      // ── npm install ─────────────────────────────────────────
      if (options.install !== false) {
        const installDirs = template === 'fullstack'
          ? [`${projectPath}/frontend`, `${projectPath}/backend`]
          : [projectPath];

        for (const dir of installDirs) {
          const dirName = dir.split(/[\\/]/).pop();
          try {
            await installDependencies(dir, dirName);
          } catch (err) {
            newline();
            error(`npm install failed for ${dirName} — run manually: cd ${name} && npm install`);
          }
        }
      }

      // ── Success panel ───────────────────────────────────────
      const elapsed = Date.now() - startTime;
      printSuccessPanel(name, template, elapsed);
    });
}
