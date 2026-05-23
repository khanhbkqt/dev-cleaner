import { createCacheCleaner } from '../utils.js';
import path from 'path';

export default [
  createCacheCleaner({
    id: 'ollama',
    name: 'Ollama Models',
    category: 'ai_models',
    paths: (ctx) => [path.join(ctx.home, '.ollama')],
    risk: 'moderate',
    description: 'Downloaded LLM model weights for Ollama',
    suggestion: '⚠️ Remove specific models: ollama rm <name>. Re-download: ollama pull <name>',
  }),

  createCacheCleaner({
    id: 'huggingface',
    name: 'Hugging Face Cache',
    category: 'ai_models',
    paths: (ctx) => [path.join(ctx.home, '.cache/huggingface')],
    risk: 'safe',
    description: 'Cached Hugging Face model downloads and datasets',
    suggestion: 'Re-downloaded on next use. Large models may take a while.',
  }),

  createCacheCleaner({
    id: 'torch-hub',
    name: 'PyTorch Hub Cache',
    category: 'ai_models',
    paths: (ctx) => [path.join(ctx.home, '.cache/torch')],
    risk: 'safe',
    description: 'PyTorch pre-trained model cache',
    suggestion: 'Re-downloaded when models are loaded.',
  }),
];
