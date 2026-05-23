import { createProjectCleaner } from '../utils.js';

export default [
  createProjectCleaner({
    id: 'node-modules',
    name: 'Node Modules',
    category: 'project_deps',
    patterns: ['node_modules'],
    risk: 'safe',
    description: 'NPM/Yarn/PNPM installed packages',
    suggestion: 'Reinstall: npm install / yarn / pnpm install',
  }),

  createProjectCleaner({
    id: 'python-venvs',
    name: 'Python Virtual Environments',
    category: 'project_deps',
    patterns: ['.venv', 'venv'],
    risk: 'safe',
    description: 'Python virtual environment',
    suggestion: 'Recreate: python -m venv .venv && pip install -r requirements.txt',
  }),

  createProjectCleaner({
    id: 'cocoapods-deps',
    name: 'CocoaPods Dependencies',
    category: 'project_deps',
    patterns: ['Pods'],
    risk: 'safe',
    description: 'CocoaPods dependencies (iOS/macOS)',
    suggestion: 'Reinstall: pod install',
  }),

  createProjectCleaner({
    id: 'tox-envs',
    name: 'Tox Environments',
    category: 'project_deps',
    patterns: ['.tox'],
    risk: 'safe',
    description: 'Tox testing environments',
    suggestion: 'Recreate: tox',
  }),
];
