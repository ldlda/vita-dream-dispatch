import { existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const rootDir = dirname(fileURLToPath(new URL('./vite.config.ts', import.meta.url)));
const IGNORE_DIRS = new Set(['dist', 'node_modules', 'public', 'shim', 'src', '.git', '.github']);

function discoverPages(): Record<string, string> {
  const inputs: Record<string, string> = {
    main: resolve(rootDir, 'index.html'),
  };
  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || IGNORE_DIRS.has(entry.name) || entry.name.startsWith('.')) {
      continue;
    }
    const htmlPath = resolve(rootDir, entry.name, 'index.html');
    if (existsSync(htmlPath)) {
      inputs[entry.name] = htmlPath;
    }
  }
  return inputs;
}

export default defineConfig({
  base: '/vita-dream-dispatch/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: discoverPages(),
    },
  },
});
