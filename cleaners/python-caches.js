import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'pip-cache',
    name: 'Pip Cache',
    category: 'package_caches',
    paths: (ctx) => [ctx.cachePath('pip'), path.join(ctx.home, '.cache/pip')],
    risk: 'safe',
    description: 'Python pip download cache',
    suggestion: 'Clean: pip cache purge',
    cleanCmd: 'pip cache purge',
  }),

  createCacheCleaner({
    id: 'uv-cache',
    name: 'UV Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.cache/uv')],
    risk: 'safe',
    description: 'Python UV package manager cache',
    suggestion: 'Clean: uv cache clean',
    cleanCmd: 'uv cache clean',
  }),
];
