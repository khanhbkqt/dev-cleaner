import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLEANERS_DIR = path.join(__dirname, 'cleaners');

/**
 * Auto-discovers and loads all cleaner modules from the cleaners/ directory.
 *
 * Each .js file in cleaners/ should export default either:
 *   - A single cleaner object  { id, name, category, scan(ctx), clean(item, ctx, dryRun) }
 *   - An array of cleaner objects
 *
 * Adding a new cleaner = drop a new .js file in cleaners/. Zero changes here.
 */
export async function loadCleaners() {
  const files = fs.readdirSync(CLEANERS_DIR)
    .filter(f => f.endsWith('.js'))
    .sort(); // alphabetical for predictable ordering

  const cleaners = [];
  const errors = [];

  for (const file of files) {
    try {
      const mod = await import(path.join(CLEANERS_DIR, file));
      const exported = mod.default;

      if (Array.isArray(exported)) {
        cleaners.push(...exported);
      } else if (exported && typeof exported.scan === 'function') {
        cleaners.push(exported);
      } else {
        errors.push({ file, error: 'No valid cleaner exported (need default with scan method)' });
      }
    } catch (err) {
      errors.push({ file, error: err.message });
    }
  }

  if (errors.length > 0) {
    // Non-fatal: log warnings but don't crash
    for (const { file, error } of errors) {
      console.error(`⚠️  Failed to load cleaner "${file}": ${error}`);
    }
  }

  return cleaners;
}
