import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'go-cache',
    name: 'Go Build & Module Cache',
    category: 'package_caches',
    paths: (ctx) => [ctx.cachePath('go-build'), path.join(ctx.home, '.cache/go-build')],
    risk: 'safe',
    description: 'Go compiler build cache and module downloads',
    suggestion: 'Clean: go clean -cache -modcache',
    cleanCmd: 'go clean -cache -modcache',
  }),

  createCacheCleaner({
    id: 'gradle-cache',
    name: 'Gradle Caches',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.gradle/caches')],
    risk: 'safe',
    description: 'Gradle build system dependency cache (Java/Kotlin/Android)',
    suggestion: 'Safe to delete. Rebuilt on next Gradle build.',
  }),

  createCacheCleaner({
    id: 'maven-repo',
    name: 'Maven Local Repository',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.m2/repository')],
    risk: 'moderate',
    description: 'Maven local artifact repository (Java)',
    suggestion: '⚠️ Re-downloaded on next build but may slow first build significantly.',
  }),

  createCacheCleaner({
    id: 'cargo-cache',
    name: 'Cargo Registry Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.cargo/registry/cache')],
    risk: 'safe',
    description: 'Rust Cargo downloaded crate cache',
    suggestion: 'Safe to delete. Crates re-downloaded when needed.',
  }),

  createCacheCleaner({
    id: 'pub-cache',
    name: 'Dart/Flutter Pub Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.pub-cache')],
    risk: 'safe',
    description: 'Dart/Flutter package cache',
    suggestion: 'Packages re-downloaded when needed.',
  }),

  createCacheCleaner({
    id: 'cocoapods-cache',
    name: 'CocoaPods Cache',
    category: 'package_caches',
    paths: (ctx) => [ctx.cachePath('CocoaPods'), path.join(ctx.home, '.cocoapods')],
    risk: 'safe',
    description: 'CocoaPods spec repo and download cache',
    suggestion: 'Clean: pod cache clean --all',
    cleanCmd: 'pod cache clean --all',
  }),

  createCacheCleaner({
    id: 'composer-cache',
    name: 'PHP Composer Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.composer/cache')],
    risk: 'safe',
    description: 'PHP Composer package cache',
    suggestion: 'Clean: composer clear-cache',
    cleanCmd: 'composer clear-cache',
  }),

  createCacheCleaner({
    id: 'nuget-cache',
    name: 'NuGet Cache',
    category: 'package_caches',
    paths: (ctx) => [path.join(ctx.home, '.nuget')],
    risk: 'safe',
    description: '.NET NuGet package cache',
    suggestion: 'Clean: dotnet nuget locals all --clear',
    cleanCmd: 'dotnet nuget locals all --clear',
  }),

  createCacheCleaner({
    id: 'homebrew-cache',
    name: 'Homebrew Cache',
    category: 'package_caches',
    paths: (ctx) => [ctx.cachePath('Homebrew')],
    risk: 'safe',
    description: 'Homebrew downloaded bottles and old formula versions',
    suggestion: 'Clean: brew cleanup -s',
    cleanCmd: 'brew cleanup -s',
    platform: 'darwin',
  }),
];
