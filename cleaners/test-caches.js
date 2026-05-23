import { createProjectCleaner } from '../utils.js';

export default [
  createProjectCleaner({
    id: 'pytest-cache',
    name: 'Pytest Cache',
    category: 'test_tools',
    patterns: ['.pytest_cache'],
    risk: 'safe',
    description: 'Pytest test cache',
    suggestion: 'Auto-regenerated on next test run',
  }),

  createProjectCleaner({
    id: 'mypy-cache',
    name: 'Mypy Cache',
    category: 'test_tools',
    patterns: ['.mypy_cache'],
    risk: 'safe',
    description: 'Mypy type-checking cache',
    suggestion: 'Auto-regenerated on next mypy run',
  }),

  createProjectCleaner({
    id: 'ruff-cache',
    name: 'Ruff Cache',
    category: 'test_tools',
    patterns: ['.ruff_cache'],
    risk: 'safe',
    description: 'Ruff Python linter cache',
    suggestion: 'Auto-regenerated on next ruff run',
  }),
];
