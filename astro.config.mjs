import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { DEFAULT_SITE_URL } from './src/lib/site.js';

// https://astro.build/config
// Tailwind CSS 3 runs through Vite's native PostCSS pipeline (postcss.config.js).
// The deprecated @astrojs/tailwind integration is not compatible with Astro 7.
export default defineConfig({
  site: DEFAULT_SITE_URL,
  integrations: [react()],
  image: {
    domains: ['images.pexels.com'],
  },
});
