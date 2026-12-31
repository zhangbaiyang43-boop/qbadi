import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 上线后把 site 换成真实域名（影响 canonical / sitemap / og:url）
export default defineConfig({
  site: 'https://qbadi.com',
  integrations: [
    sitemap({
      // lastmod 精细化：daily 页每日更新给构建日当天；其余页内容基本静态，不发假 lastmod
      serialize(item) {
        if (item.url.includes('/daily/')) {
          const d = new Date(Date.now() + 8 * 3600 * 1000); // 北京时间
          item.lastmod = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }
        return item;
      },
    }),
  ],
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
});
