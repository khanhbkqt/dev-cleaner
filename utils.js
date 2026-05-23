import { exec } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

const HOME = os.homedir();
const PLATFORM = process.platform;

// ─── Security Helpers ─────────────────────────────────────────

/**
 * Escape a filesystem path for safe use in shell commands.
 * Replaces single quotes so the path can be wrapped in single quotes.
 */
export function shellEscape(p) {
  return `'${p.replace(/'/g, "'\\''")}'`;
}

/**
 * Validate a directory-name pattern used in `find -name`.
 * Only allows alphanumeric, dot, dash, underscore, and leading dot.
 * Throws if the pattern looks dangerous.
 */
export function validatePattern(p) {
  if (!/^\.?[\w\-. ]+$/.test(p)) {
    throw new Error(`Invalid cleaner pattern: "${p}"`);
  }
  return p;
}

/**
 * Validate a user-supplied scan path.
 * Rejects paths outside of HOME to prevent accidental root scanning.
 */
export function validateScanPath(p) {
  const resolved = path.resolve(p);
  // Allow HOME itself or subdirectories
  if (resolved !== HOME && !resolved.startsWith(HOME + path.sep)) {
    throw new Error(`Scan path outside of home directory is not allowed: ${p}`);
  }
  return resolved;
}

// ─── Core Utilities ──────────────────────────────────────────

export function runCmd(command, timeout = 30000) {
  return new Promise((resolve) => {
    exec(command, { timeout }, (error, stdout) => {
      resolve(error ? '' : stdout.trim());
    });
  });
}

export function formatSize(kb) {
  if (!kb || isNaN(kb)) return '0 B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let i = 0, size = kb;
  while (size >= 1024 && i < units.length - 1) { size /= 1024; i++; }
  return `${size.toFixed(1)} ${units[i]}`;
}

export async function getFolderSizeKB(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  const out = await runCmd(`du -sk ${shellEscape(dirPath)} 2>/dev/null`);
  const m = out.match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

export async function getDiskInfo() {
  const out = await runCmd('df -k /');
  const lines = out.split('\n');
  if (lines.length < 2) return null;
  const parts = lines[1].split(/\s+/);
  return {
    totalKB: parseInt(parts[1]) || 0,
    usedKB: parseInt(parts[2]) || 0,
    availKB: parseInt(parts[3]) || 0,
    percentUsed: parts[4] || '?',
  };
}

// ─── OS-Aware Helpers ────────────────────────────────────────

export function isMac() { return PLATFORM === 'darwin'; }

export function cachePath(...segments) {
  if (isMac()) return path.join(HOME, 'Library', 'Caches', ...segments);
  return path.join(HOME, '.cache', ...segments);
}

// ─── Context Builder (injected into every cleaner) ───────────

export function createContext(config) {
  return {
    home: HOME,
    platform: PLATFORM,
    scanPaths: config.scanPaths,
    depth: config.depth,
    minSizeKB: config.minSizeKB,
    // Utility methods available to all cleaners
    runCmd,
    getFolderSizeKB,
    formatSize,
    isMac,
    cachePath,
  };
}

// ─── CLI Argument Parser ─────────────────────────────────────

export function parseCliArgs() {
  const args = process.argv.slice(2);
  const config = { scanPaths: [], depth: 4, dryRun: false, minSizeKB: 10 * 1024 };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--path': case '-p':
        if (args[i + 1]) {
          try {
            config.scanPaths.push(validateScanPath(args[++i]));
          } catch (e) {
            console.error(`⚠️  ${e.message}`);
            process.exit(1);
          }
        }
        break;
      case '--depth': case '-d':
        if (args[i + 1]) config.depth = parseInt(args[++i], 10) || 4;
        break;
      case '--dry-run':
        config.dryRun = true;
        break;
      case '--min-size':
        if (args[i + 1]) config.minSizeKB = (parseInt(args[++i], 10) || 10) * 1024;
        break;
      case '--help': case '-h':
        console.log(`
🧹 DevCleaner TUI — Plugin-based developer disk cleaner

Usage: node index.js [options]

Options:
  --path, -p <dir>    Directory to scan for project junk (repeatable)
  --depth, -d <n>     Max scan depth (default: 4)
  --min-size <MB>     Min item size in MB to display (default: 10)
  --dry-run           Preview without deleting anything
  --help, -h          Show this help
`);
        process.exit(0);
    }
  }

  if (config.scanPaths.length === 0) {
    config.scanPaths = detectProjectDirs();
  }
  return config;
}

// ─── Auto-detect common project directories ──────────────────

export function detectProjectDirs() {
  const candidates = [
    'Projects', 'projects', 'Developer', 'developer', 'Dev', 'dev',
    'Code', 'code', 'Workspace', 'workspace', 'src', 'repos', 'Repos',
    'git', 'Git', 'work', 'Work', 'Sites', 'sites', 'www', 'htdocs',
  ];
  const seenInodes = new Set();
  const found = [];
  for (const name of candidates) {
    const full = path.join(HOME, name);
    try {
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        const ino = String(stat.ino);
        if (!seenInodes.has(ino)) {
          seenInodes.add(ino);
          found.push(full);
        }
      }
    } catch { /* skip non-existent */ }
  }
  return found;
}

// ─── Category Definitions ────────────────────────────────────

export const CATEGORIES = {
  project_deps:    { icon: '📁', label: 'Project Dependencies',     order: 1 },
  build_artifacts: { icon: '🔨', label: 'Build Artifacts',          order: 2 },
  package_caches:  { icon: '📦', label: 'Package Manager Caches',   order: 3 },
  test_tools:      { icon: '🧪', label: 'Test & Dev Tool Caches',   order: 4 },
  containers:      { icon: '🐳', label: 'Containers & VMs',         order: 5 },
  ai_models:       { icon: '🤖', label: 'AI / ML Models',           order: 6 },
  downloads:       { icon: '📥', label: 'Large Downloads (>100MB)', order: 7 },
  logs:            { icon: '📝', label: 'Logs & Temp Files',        order: 8 },
};

// ═══════════════════════════════════════════════════════════════
// CLEANER FACTORIES
// Drop-in cleaner modules use these to avoid boilerplate.
// ═══════════════════════════════════════════════════════════════

/**
 * Factory for cleaners that scan project directories for specific
 * directory-name patterns (e.g. node_modules, .venv, .next).
 *
 * Usage in a cleaner file:
 *   import { createProjectCleaner } from '../utils.js';
 *   export default createProjectCleaner({ id, patterns, ... });
 */
export function createProjectCleaner({ id, name, category, patterns, risk, description, suggestion }) {
  return {
    id,
    name,
    category,

    async scan(ctx) {
      // Validate patterns before injecting into shell
      const safePatterns = patterns.map(validatePattern);
      const nameFilters = safePatterns.map(p => `-name ${shellEscape(p)}`).join(' -o ');
      const results = [];

      for (const baseDir of ctx.scanPaths) {
        if (!fs.existsSync(baseDir)) continue;

        // Use shellEscape so paths with special chars are safe
        const cmd = `find ${shellEscape(baseDir)} -maxdepth ${ctx.depth} \\( ${nameFilters} \\) -type d -prune 2>/dev/null`;
        const stdout = await ctx.runCmd(cmd, 60000);
        if (!stdout) continue;

        for (const itemPath of stdout.split('\n').filter(Boolean)) {
          const dirName = path.basename(itemPath);
          if (!safePatterns.includes(dirName)) continue;

          const sizeKB = await ctx.getFolderSizeKB(itemPath);
          if (sizeKB < ctx.minSizeKB) continue;

          results.push({
            id: `${id}_${itemPath}`,
            name: `~/${path.relative(ctx.home, itemPath)}`,
            path: itemPath,
            sizeKB,
            category,
            risk,
            description,
            suggestion,
            selected: false,
            cleanCmd: null,
          });
        }
      }

      return results.sort((a, b) => b.sizeKB - a.sizeKB);
    },

    async clean(item, ctx, dryRun) {
      if (dryRun) return { success: true, message: '[DRY RUN]' };
      // Use Node.js fs API only — never pass item.path to a shell command
      try {
        fs.rmSync(item.path, { recursive: true, force: true });
        return { success: true, message: 'Deleted' };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },
  };
}

/**
 * Factory for cleaners that check known global cache paths.
 *
 * `paths` is a function (ctx) => string[] returning candidate
 * paths to check. The first existing path is used.
 *
 * Usage in a cleaner file:
 *   import { createCacheCleaner } from '../utils.js';
 *   export default createCacheCleaner({ id, paths: (ctx) => [...], ... });
 */
export function createCacheCleaner({ id, name, category, paths, risk, description, suggestion, cleanCmd, platform }) {
  return {
    id,
    name,
    category,

    async scan(ctx) {
      // Skip if restricted to a specific platform
      if (platform && ctx.platform !== platform) return [];

      const candidates = typeof paths === 'function' ? paths(ctx) : paths;

      // Find first existing path
      let foundPath = null;
      for (const p of candidates) {
        try { if (fs.existsSync(p)) { foundPath = p; break; } } catch { /* skip */ }
      }
      if (!foundPath) return [];

      const sizeKB = await ctx.getFolderSizeKB(foundPath);
      if (sizeKB < ctx.minSizeKB) return [];

      const displayPath = foundPath.startsWith(ctx.home)
        ? `~/${path.relative(ctx.home, foundPath)}`
        : foundPath;

      return [{
        id,
        name: `${name} (${displayPath})`,
        path: foundPath,
        sizeKB,
        category,
        risk,
        description,
        suggestion,
        selected: false,
        cleanCmd: cleanCmd || null,
      }];
    },

    async clean(item, ctx, dryRun) {
      if (dryRun) return { success: true, message: '[DRY RUN]' };
      try {
        if (item.cleanCmd) {
          // cleanCmd is an allowlisted string defined in the bundled cleaner source
          // (never constructed from user input or filesystem data)
          await ctx.runCmd(item.cleanCmd, 60000);
          return { success: true, message: `Ran: ${item.cleanCmd}` };
        }
        // Use Node.js fs API only — never pass item.path to a shell command
        fs.rmSync(item.path, { recursive: true, force: true });
        return { success: true, message: 'Deleted' };
      } catch (err) {
        return { success: false, message: err.message };
      }
    },
  };
}
