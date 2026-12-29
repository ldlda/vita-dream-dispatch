import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { createSatteriMermaidPlugin } from './src/lib/rehype-mermaid-source.mjs';

/** Supports `## Heading [#custom-id]` in Astro 7 Sätteri Markdown & MDX without fighting JSX `{...}`. */
const headingBracketIdPlugin = {
  name: 'heading-bracket-id',
  element: {
    filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    visit(node, ctx) {
      const last = node.children?.[node.children.length - 1];
      if (!last || last.type !== 'text') return;
      const match = last.value.match(/\s+\[#([A-Za-z0-9_-]+)\]\s*$/);
      if (!match) return;
      ctx.replaceNode(last, { type: 'text', value: last.value.slice(0, match.index) });
      ctx.setProperty(node, 'id', match[1]);
    },
  },
};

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
  markdown: {
    syntaxHighlight: {
      type: 'shiki',
      excludeLangs: ['mermaid'],
    },
    processor: satteri({
      hastPlugins: [headingBracketIdPlugin, createSatteriMermaidPlugin()],
    }),
  },
  integrations: [mdx(), react(), closeMermaidBrowserIntegration],
  vite: {
    plugins: [tailwindcss()],
  },
});
