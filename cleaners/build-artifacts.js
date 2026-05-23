import { createProjectCleaner } from '../utils.js';

export default [
  createProjectCleaner({
    id: 'nextjs-cache',
    name: 'Next.js Build',
    category: 'build_artifacts',
    patterns: ['.next'],
    risk: 'safe',
    description: 'Next.js build output & cache',
    suggestion: 'Rebuild: npm run build',
  }),

  createProjectCleaner({
    id: 'nuxtjs-cache',
    name: 'Nuxt.js Build',
    category: 'build_artifacts',
    patterns: ['.nuxt', '.output'],
    risk: 'safe',
    description: 'Nuxt.js / Nitro build output & cache',
    suggestion: 'Rebuild: npm run build',
  }),

  createProjectCleaner({
    id: 'turbo-cache',
    name: 'Turborepo Cache',
    category: 'build_artifacts',
    patterns: ['.turbo'],
    risk: 'safe',
    description: 'Turborepo build cache',
    suggestion: 'Auto-regenerated on next build',
  }),

  createProjectCleaner({
    id: 'parcel-cache',
    name: 'Parcel Cache',
    category: 'build_artifacts',
    patterns: ['.parcel-cache'],
    risk: 'safe',
    description: 'Parcel bundler cache',
    suggestion: 'Auto-regenerated on next build',
  }),

  createProjectCleaner({
    id: 'sveltekit-cache',
    name: 'SvelteKit Build',
    category: 'build_artifacts',
    patterns: ['.svelte-kit'],
    risk: 'safe',
    description: 'SvelteKit build artifacts',
    suggestion: 'Rebuild: npm run build',
  }),

  createProjectCleaner({
    id: 'expo-cache',
    name: 'Expo Build Cache',
    category: 'build_artifacts',
    patterns: ['.expo'],
    risk: 'safe',
    description: 'Expo / React Native build cache',
    suggestion: 'Auto-regenerated on next expo start',
  }),

  createProjectCleaner({
    id: 'angular-cache',
    name: 'Angular Cache',
    category: 'build_artifacts',
    patterns: ['.angular'],
    risk: 'safe',
    description: 'Angular CLI cache',
    suggestion: 'Auto-regenerated on next ng build',
  }),
];
