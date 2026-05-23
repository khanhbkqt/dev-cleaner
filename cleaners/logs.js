import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'pm2-logs',
    name: 'PM2 Logs',
    category: 'logs',
    paths: (ctx) => [path.join(ctx.home, '.pm2/logs')],
    risk: 'safe',
    description: 'PM2 process manager stdout/stderr log files',
    suggestion: 'Clean: pm2 flush',
    cleanCmd: 'pm2 flush',
  }),

  createCacheCleaner({
    id: 'npm-logs',
    name: 'NPM Debug Logs',
    category: 'logs',
    paths: (ctx) => [path.join(ctx.home, '.npm/_logs')],
    risk: 'safe',
    description: 'NPM error and debug log files',
    suggestion: 'Safe to delete. New logs created as needed.',
  }),
];
