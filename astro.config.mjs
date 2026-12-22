import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

const closeMermaidBrowserIntegration = {
  name: 'close-mermaid-browser',
  hooks: {
    'astro:build:done': async () => {
      if (typeof globalThis.__vdfnCloseMermaidBrowser === 'function') {
        await globalThis.__vdfnCloseMermaidBrowser();
      }
    },
  },
};

export default defineConfig({
  site: 'https://ldlda.github.io',
  base: '/vita-dream-dispatch',
  trailingSlash: 'always',
  integrations: [react(), closeMermaidBrowserIntegration],
  vite: {
    plugins: [tailwindcss()],
  },
});
