import rss from '@astrojs/rss';
import { CATS } from '../data/index.mjs';
import { EN_PAGES } from '../data/en/enPages.mjs';
import fs from 'node:fs';
import path from 'node:path';

/* RSS 内容源：老站精选 8×5 + kw 每日长尾最新 15 + /en/ 最新 10——与站点每日更新节奏同步（40 条静态旧版已弃） */
const readJson = p => {
  try { return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), p), 'utf8')); } catch { return []; }
};
const kw = readJson('src/data/kwAuto.json');
const enAuto = readJson('src/data/en/enAuto.json');

export function GET(context) {
  const now = new Date();
  const curated = CATS.flatMap(c =>
    c.words.slice(0, 5).map(w => ({
      title: `${w} - ${c.name}风格网名`,
      link: `/name/${w}/`,
      description: c.desc.slice(0, 80),
      pubDate: now,
    }))
  );
  const kwLatest = kw
    .slice()
    .sort((a, b) => (a.iso || '').localeCompare(b.iso || ''))
    .slice(-15)
    .map(e => ({
      title: `${e.date || e.iso} ${e.platform} ${e.type}网名`,
      link: `/kw/${e.slug}/`,
      description: `${e.date || e.iso} 更新的 ${e.platform} 平台 ${e.type}网名专题，含逐字解析与搭配建议。`,
      pubDate: e.iso ? new Date(e.iso + 'T09:00:00+08:00') : now,
    }));
  const enLatest = EN_PAGES
    .slice()
    .sort((a, b) => (a.iso || '').localeCompare(b.iso || ''))
    .slice(-10)
    .map(p => ({
      title: `English name ideas · ${p.platName} · ${p.iso}`,
      link: p.href,
      description: `${p.adjName} ${p.platName} ${p.typeName} for ${p.iso} — 12 copy-ready picks.`,
      pubDate: p.iso ? new Date(p.iso + 'T09:00:00+08:00') : now,
    }));
  const items = [...curated, ...kwLatest, ...enLatest];
  return rss({
    title: '取名吧 · 每日网名',
    description: '每天更新好网名',
    site: context.site,
    items,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<atom:link href="https://qbadi.com/rss.xml" rel="self" type="application/rss+xml"/><lastBuildDate>${now.toUTCString()}</lastBuildDate>`,
  });
}
