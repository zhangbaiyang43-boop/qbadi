import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 上线后把 site 换成真实域名（影响 canonical / sitemap / og:url）
export default defineConfig({
  site: 'https://qbadi.pages.dev',
  integrations: [sitemap()],
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
});
