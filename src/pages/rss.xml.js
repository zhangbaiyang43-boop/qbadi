import rss from '@astrojs/rss';
import { CATS } from '../data/index.mjs';

export function GET(context) {
  const items = CATS.flatMap(c =>
    c.words.slice(0, 5).map(w => ({
      title: `${w} - ${c.name}风格网名`,
      link: `/name/${w}/`,
      description: c.desc.slice(0, 80),
      pubDate: new Date(),
    }))
  );
  return rss({ title: '取名吧 · 每日网名', description: '每天更新好网名', site: context.site, items });
}
