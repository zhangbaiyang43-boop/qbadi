/* 热词反查共享实现（三端单点：组页渲染 / check:expand --hotword 校验 / 日报 JSON）。
   语义：遍历 KW_PAGES，对每页复刻 [slug].astro 渲染（seededShuffle(slug·排序) 取前 12），
   记录热词的最新命中 newestHit 与临期命中 urgentHit（days∈[0,2]，最临天数优先、平手取 iso 更新）。 */
import { KW_PAGES, kwBuild } from './kw.mjs';
import { seededShuffle } from './daily.mjs';

/** 详情页实际展示的词（与 [slug].astro 渲染同源） */
export function shownNames(slug) {
  const p = KW_PAGES.find(x => x.slug === slug);
  if (!p) return null;
  return seededShuffle(kwBuild(p).names, slug + '·排序').slice(0, 12);
}

/**
 * 热词反查索引。
 * @param {string[]|Set<string>} hotWords 热词清单
 * @returns {{ newestHit: Object<string,{slug,iso,date,days}>, urgentHit: Object<string,{slug,iso,date,days}> }}
 */
export function buildHotIndex(hotWords) {
  const hotSet = hotWords instanceof Set ? hotWords : new Set(hotWords);
  const newestHit = {}; // word -> 最新命中（兜底）
  const urgentHit = {}; // word -> 临期命中（days<=2，优先取最临）
  for (const p of KW_PAGES) {
    const kw = kwBuild(p);
    const shown = seededShuffle(kw.names, p.slug + '·排序').slice(0, 12);
    for (const w of shown) {
      if (!hotSet.has(w)) continue;
      const cur = newestHit[w];
      if (!cur || p.iso > cur.iso) newestHit[w] = { slug: p.slug, iso: p.iso, date: p.date, days: kw.days };
      if (kw.days >= 0 && kw.days <= 2) {
        const u = urgentHit[w];
        if (!u || kw.days < u.days || (kw.days === u.days && p.iso > u.iso)) urgentHit[w] = { slug: p.slug, iso: p.iso, date: p.date, days: kw.days };
      }
    }
  }
  return { newestHit, urgentHit };
}
