import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://ldlda.github.io',
  base: '/vita-dream-dispatch',
  trailingSlash: 'always',
  integrations: [react()],
});
