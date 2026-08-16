# DevX CLI (`dx`)

> A professional, modular developer experience CLI — scaffolding, AI-powered tooling, and DevOps automation in one command.

![DevX CLI](https://img.shields.io/badge/DevX_CLI-v1.0.0-cyan?style=for-the-badge)
![Node](https://img.shields.io/badge/Node.js-≥18-green?style=for-the-badge)
![License](https://img.shields.io/badge/License-ISC-blue?style=for-the-badge)

---

## Installation

```bash
npm install -g devx-cli
```

Or run locally (from the devx-cli directory):

```bash
node bin/dx --help
```

---

## Commands

### Project Creation

```bash
dx new                    # Interactive project creation
dx new react my-app       # React + Vite + Tailwind CSS
dx new node-api my-api    # Express API + Jest
dx new fullstack my-app   # React + Node + Docker + devx.yml
```

### Development Workflow

```bash
dx init                   # Initialize DevX in an existing project
dx run                    # Start the development server (auto-detects npm scripts)
dx build                  # Build for production
dx test                   # Run the test suite
dx deploy                 # Deploy the application (reads devx.yml tasks)
```

### System Diagnostics

```bash
dx doctor                 # Check Node.js, npm, Git, Docker, Ollama, devx.yml
```

### AI-Powered Code Generation (requires Ollama)

```bash
dx ai analyze              # Analyze project and suggest improvements
dx ai create-endpoint      # Generate a REST endpoint interactively
dx ai refactor <file>      # Refactor a source file
dx ai generate-tests <file> # Generate unit tests for a file
dx ai document <file>       # Add JSDoc documentation to a file
dx ai generate-auth         # Generate a complete auth system
```

### Docker

```bash
dx docker init             # Generate Dockerfile + docker-compose.yml
dx docker run              # Build and start containers
dx docker run -d           # Run containers in background
dx docker logs             # Stream logs in real time
dx docker logs -n 100      # Show last 100 lines then follow
```

### Task Runner

```bash
dx task build              # Run "build" task from devx.yml
dx task deploy             # Run "deploy" task from devx.yml
dx task <name>             # Run any named task from devx.yml
```

### Plugin System

```bash
dx plugin install <name>   # Install a DevX plugin from npm
dx plugin list             # List installed plugins
```

---

## `devx.yml` Configuration

Place a `devx.yml` in your project root to configure tasks and AI settings:

```yaml
project:
  name: mi-aplicacion
  type: fullstack

tasks:
  build:
    - npm install
    - npm run build
    - npm run test
  deploy:
    - dx docker run -d
    - echo "Deployed!"

ai:
  model: deepseek-coder
  context_files:
    - src/
    - package.json
```

---

## AI Setup (Ollama)

DevX CLI uses a **local Ollama** instance — no cloud APIs, no costs.

1. Install Ollama: [https://ollama.ai](https://ollama.ai)
2. Start it: `ollama serve`
3. Pull a model: `ollama pull deepseek-coder`

DevX will fallback to `qwen2.5-coder` if `deepseek-coder` is unavailable.

---

## Project Templates

### `dx new react`

```
my-app/
├── src/
│   ├── App.jsx          ← Ready-to-run React component
│   ├── main.jsx
│   ├── index.css        ← Tailwind CSS configured
│   └── components/
├── public/
├── vite.config.js
├── tailwind.config.js
├── package.json         ← Vite + React + Tailwind + Vitest
└── .gitignore
```

### `dx new node-api`

```
my-api/
├── src/
│   ├── index.js         ← Express app with middleware
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   └── config/
├── tests/
├── .env.example
├── package.json         ← Express + dotenv + Helmet + CORS + Jest
└── .gitignore
```

### `dx new fullstack`

```
my-fullstack/
├── frontend/            ← React + Vite + Tailwind
├── backend/             ← Express API
├── database/
│   └── schema.sql
├── docker/
│   ├── Dockerfile
│   └── docker-compose.yml
├── tests/
├── devx.yml             ← Task configuration
└── README.md
```

---

## Stack

| Package | Purpose |
|---------|---------|
| `commander` | CLI command parsing |
| `inquirer` | Interactive prompts |
| `chalk` | Terminal colors |
| `ora` | Spinners & loaders |
| `execa` | Child process execution |
| `fs-extra` | Enhanced file system |
| `js-yaml` | devx.yml parsing |
| `axios` | Ollama HTTP client |

---

## UX Conventions

| Symbol | Meaning |
|--------|---------|
| ✅ Green | Success |
| ⚠️ Yellow | Warning |
| ❌ Red | Error |
| ⏳ Spinner | In-progress operation |

---

## License

ISC © DevX CLI
