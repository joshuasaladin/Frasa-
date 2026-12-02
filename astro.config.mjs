import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Keep `site` in sync with business.url in src/data/site.ts
export default defineConfig({
  site: 'https://frasa-website.onrender.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  build: { format: 'directory' },
});
