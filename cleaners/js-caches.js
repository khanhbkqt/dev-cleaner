import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'npm-cache',
    name: 'NPM Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.npm')],
    risk: 'safe',
    description: 'Cached copies of downloaded npm packages',
    suggestion: 'Clean: npm cache clean --force',
    cleanCmd: 'npm cache clean --force',
  }),

  createCacheCleaner({
    id: 'pnpm-store',
    name: 'PNPM Store',
    category: 'package_caches',
    paths: (ctx) => [
      path.join(ctx.home, '.local/share/pnpm/store'),
      ctx.cachePath('pnpm'),
      path.join(ctx.home, 'Library/pnpm/store'),
    ],
    risk: 'safe',
    description: 'PNPM content-addressable package store',
    suggestion: 'Clean: pnpm store prune',
    cleanCmd: 'pnpm store prune',
  }),

  createCacheCleaner({
    id: 'yarn-cache',
    name: 'Yarn Cache',
    category: 'package_caches',
    paths: (ctx) => [ctx.cachePath('yarn'), path.join(ctx.home, '.yarn/cache')],
    risk: 'safe',
    description: 'Yarn package manager cache',
    suggestion: 'Clean: yarn cache clean',
    cleanCmd: 'yarn cache clean',
  }),

  createCacheCleaner({
    id: 'bun-cache',
    name: 'Bun Install Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.bun/install/cache')],
    risk: 'safe',
    description: 'Bun package manager install cache',
    suggestion: 'Safe to delete. Re-downloaded when needed.',
  }),
];
