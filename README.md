# 🧹 dev-cleaner

> Plugin-based TUI disk cleaner for developers — find and remove junk in seconds.

![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Linux-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Why?

Developer machines accumulate GBs of junk fast:
- `node_modules` across 50 projects
- `.next` / `.turbo` / `.parcel-cache` build artifacts
- Ollama LLM models, Hugging Face caches
- Docker VM disks, iOS Simulators
- npm, pip, gradle, cargo, yarn caches

**dev-cleaner** finds all of it, shows you what's safe to delete, and cleans it with your explicit confirmation.

---

## Quick Start

```bash
curl -fsSL https://raw.githubusercontent.com/khanhbkqt/dev-cleaner/main/run.sh | bash
```

Or run directly with Node (no install needed):

```bash
npx dev-cleaner@latest
```

---

## Features

- **30+ scan patterns** across 8 categories
- **Plugin architecture** — drop a `.js` into `cleaners/` to add new targets
- **Risk levels** — `SAFE / MODERATE / RISKY` per item
- **Dry-run mode** — preview without touching anything
- **Auto-detects** project directories from common names (`Projects`, `Dev`, `Code`, `src`...)
- **macOS + Linux** cross-platform
- **Zero dependencies** — pure Node.js ESM

### Scan Categories

| Category | What's Detected |
|---|---|
| 📁 Project Deps | `node_modules`, `.venv`, `Pods`, `.tox` |
| 🔨 Build Artifacts | `.next`, `.nuxt`, `.turbo`, `.parcel-cache`, `.svelte-kit`, Xcode DerivedData |
| 📦 Package Caches | npm, pnpm, yarn, bun, pip, uv, go, gradle, maven, cargo, pub, homebrew... |
| 🧪 Test Tools | Playwright, Cypress, Electron, node-gyp |
| 🐳 Containers | Docker Desktop VM, iOS Simulators |
| 🤖 AI/ML Models | Ollama, Hugging Face, PyTorch Hub |
| 📥 Downloads | Files >100MB in `~/Downloads` |
| 📝 Logs | PM2 logs, npm debug logs |

---

## Usage

```bash
# Auto-detect project directories
node index.js

# Specify directories to scan
node index.js --path ~/projects --path ~/work

# Dry-run (preview, no deletion)
node index.js --dry-run

# Lower the size threshold
node index.js --min-size 1   # show items > 1MB (default: 10MB)

# Set max scan depth
node index.js --depth 6
```

### Keyboard Controls

| Key | Action |
|---|---|
| `↑` / `↓` | Navigate |
| `Space` | Toggle select |
| `a` | Select / deselect all |
| `i` | Show item details & clean suggestion |
| `Enter` | Proceed to clean confirmation |
| `q` / `Esc` | Quit |

---

## Adding a Custom Cleaner

Create a file in `cleaners/` — it auto-loads on next run. No other changes needed.

**Simple cache cleaner (10 lines):**

```js
// cleaners/my-tool.js
import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default createCacheCleaner({
  id: 'my-tool-cache',
  name: 'My Tool Cache',
  category: 'package_caches',     // see CATEGORIES in utils.js
  paths: (ctx) => [path.join(ctx.home, '.my-tool/cache')],
  risk: 'safe',
  description: 'Cache for My Tool',
  suggestion: 'Run: my-tool cache clean',
  cleanCmd: 'my-tool cache clean',
});
```

**Pattern-based project cleaner:**

```js
// cleaners/build-output.js
import { createProjectCleaner } from '../utils.js';

export default createProjectCleaner({
  id: 'dist-output',
  name: 'Dist Output',
  category: 'build_artifacts',
  patterns: ['dist', 'out'],
  risk: 'moderate',
  description: 'Build output directories',
  suggestion: 'Rebuild: npm run build',
});
```

---

## Security

- All paths are escaped before passing to shell commands
- Pattern names are validated (alphanumeric + `.` + `-` + `_` only)
- `--path` is restricted to subdirectories of `$HOME`
- Deletion uses Node.js `fs.rmSync()` only — paths never touch the shell
- `cleanCmd` strings are defined in bundled source, never constructed from user input

See [SECURITY.md](SECURITY.md) to report vulnerabilities.

---

## Requirements

- Node.js 18+
- macOS or Linux
- Standard Unix tools: `find`, `du`, `df`

---

## License

MIT © [khanhbkqt](https://github.com/khanhbkqt)
