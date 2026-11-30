import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'nutrition-blog',
    compatibilityDate: '2026-11-30',
    assets: {
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: '404-page',
    },
  },
});
