import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'playwright',
    name: 'Playwright Browsers',
    category: 'test_tools',
    paths: (ctx) => [ctx.cachePath('ms-playwright'), path.join(ctx.home, '.cache/ms-playwright')],
    risk: 'safe',
    description: 'Playwright test framework browser binaries (Chromium, Firefox, WebKit)',
    suggestion: 'Reinstall: npx playwright install',
  }),

  createCacheCleaner({
    id: 'cypress',
    name: 'Cypress Cache',
    category: 'test_tools',
    paths: (ctx) => [ctx.cachePath('Cypress'), path.join(ctx.home, '.cache/Cypress')],
    risk: 'safe',
    description: 'Cypress E2E test framework browser binaries',
    suggestion: 'Reinstall: npx cypress install',
  }),

  createCacheCleaner({
    id: 'electron-cache',
    name: 'Electron Cache',
    category: 'test_tools',
    paths: (ctx) => [ctx.cachePath('electron'), path.join(ctx.home, '.cache/electron')],
    risk: 'safe',
    description: 'Cached Electron framework downloads',
    suggestion: 'Re-downloaded automatically when needed.',
  }),

  createCacheCleaner({
    id: 'electron-builder',
    name: 'Electron Builder Cache',
    category: 'test_tools',
    paths: (ctx) => [ctx.cachePath('electron-builder'), path.join(ctx.home, '.cache/electron-builder')],
    risk: 'safe',
    description: 'Electron Builder packaging cache',
    suggestion: 'Re-downloaded on next build.',
  }),

  createCacheCleaner({
    id: 'node-gyp',
    name: 'node-gyp Cache',
    category: 'test_tools',
    paths: (ctx) => [
      ctx.cachePath('node-gyp'),
      path.join(ctx.home, '.cache/node-gyp'),
      path.join(ctx.home, '.node-gyp'),
    ],
    risk: 'safe',
    description: 'Node.js native addon build headers and binaries',
    suggestion: 'Re-downloaded when native modules are compiled.',
  }),
];
