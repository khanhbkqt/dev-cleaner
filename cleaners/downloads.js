import fs from 'fs';
import path from 'path';

export default {
  id: 'large-downloads',
  name: 'Large Downloads',
  category: 'downloads',

  async scan(ctx) {
    const downloadsPath = path.join(ctx.home, 'Downloads');
    if (!fs.existsSync(downloadsPath)) return [];

    const cmd = `find "${downloadsPath}" -maxdepth 2 -type f -size +100M 2>/dev/null`;
    const stdout = await ctx.runCmd(cmd);
    if (!stdout) return [];

    const results = [];
    for (const filePath of stdout.split('\n').filter(Boolean)) {
      try {
        const stats = fs.statSync(filePath);
        const sizeKB = Math.round(stats.size / 1024);
        if (sizeKB < ctx.minSizeKB) continue;

        const ext = path.extname(filePath).toLowerCase();
        const isInstaller = ['.dmg', '.pkg', '.zip', '.tar.gz', '.iso'].includes(ext);

        results.push({
          id: `dl_${path.basename(filePath)}`,
          name: `📥 ${path.basename(filePath)}`,
          path: filePath,
          sizeKB,
          category: 'downloads',
          risk: isInstaller ? 'safe' : 'moderate',
          description: `Large file in ~/Downloads (${ext || 'no extension'})`,
          suggestion: isInstaller
            ? 'Installer file — safe to delete after installation.'
            : 'Review before deleting — may be important.',
          selected: false,
          cleanCmd: null,
        });
      } catch { /* skip inaccessible */ }
    }

    return results.sort((a, b) => b.sizeKB - a.sizeKB);
  },

  async clean(item, ctx, dryRun) {
    if (dryRun) return { success: true, message: '[DRY RUN]' };
    try {
      fs.unlinkSync(item.path);
      return { success: true, message: 'Deleted' };
    } catch (err) {
      return { success: false, message: err.message };
    }
  },
};
