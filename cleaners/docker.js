import fs from 'fs';
import path from 'path';

export default {
  id: 'docker',
  name: 'Docker',
  category: 'containers',

  async scan(ctx) {
    // Docker path depends on OS
    const candidates = ctx.isMac()
      ? [path.join(ctx.home, 'Library/Containers/com.docker.docker')]
      : ['/var/lib/docker'];

    let foundPath = null;
    for (const p of candidates) {
      try { if (fs.existsSync(p)) { foundPath = p; break; } } catch {}
    }
    if (!foundPath) return [];

    const sizeKB = await ctx.getFolderSizeKB(foundPath);
    if (sizeKB < ctx.minSizeKB) return [];

    const displayPath = foundPath.startsWith(ctx.home)
      ? `~/${path.relative(ctx.home, foundPath)}`
      : foundPath;

    return [{
      id: 'docker-vm',
      name: `Docker Desktop VM Disk (${displayPath})`,
      path: foundPath,
      sizeKB,
      category: 'containers',
      risk: 'risky',
      description: 'Docker Desktop virtual disk containing ALL images, containers, and volumes',
      suggestion: '⚠️ Start Docker Desktop → run: docker system prune -a --volumes',
      selected: false,
      cleanCmd: 'docker system prune -a -f --volumes',
    }];
  },

  async clean(item, ctx, dryRun) {
    if (dryRun) return { success: true, message: '[DRY RUN]' };
    try {
      await ctx.runCmd(item.cleanCmd, 120000);
      return { success: true, message: 'Ran: docker system prune' };
    } catch (err) {
      return { success: false, message: `Docker prune failed: ${err.message}. Is Docker running?` };
    }
  },
};
