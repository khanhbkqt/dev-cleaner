import { createCacheCleaner } from '../utils.js';
import path from 'path';

// Only loaded on macOS (platform filter on each cleaner)
export default [
  createCacheCleaner({
    id: 'xcode-derived',
    name: 'Xcode DerivedData',
    category: 'build_artifacts',
    paths: (ctx) => [path.join(ctx.home, 'Library/Developer/Xcode/DerivedData')],
    risk: 'safe',
    description: 'Xcode build artifacts and index data for all projects',
    suggestion: 'Rebuilt automatically on next Xcode build. May slow first compile.',
    platform: 'darwin',
  }),

  createCacheCleaner({
    id: 'xcode-archives',
    name: 'Xcode Archives',
    category: 'build_artifacts',
    paths: (ctx) => [path.join(ctx.home, 'Library/Developer/Xcode/Archives')],
    risk: 'moderate',
    description: 'Xcode archived builds (.xcarchive)',
    suggestion: "⚠️ Only delete if you don't need old archives for App Store re-submissions.",
    platform: 'darwin',
  }),

  createCacheCleaner({
    id: 'ios-simulators',
    name: 'iOS Simulator Data',
    category: 'containers',
    paths: (ctx) => [path.join(ctx.home, 'Library/Developer/CoreSimulator/Devices')],
    risk: 'moderate',
    description: 'iOS Simulator device images, installed apps, and data',
    suggestion: 'Clean safely: xcrun simctl delete unavailable',
    cleanCmd: 'xcrun simctl delete unavailable',
    platform: 'darwin',
  }),
];
