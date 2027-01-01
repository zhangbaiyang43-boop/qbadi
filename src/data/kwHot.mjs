/* 热词反查共享实现（三端单点：组页渲染 / check:expand --hotword 校验 / 日报 JSON）。
   语义：遍历 KW_PAGES，对每页复刻 [slug].astro 渲染（seededShuffle(slug·排序) 取前 12），
   记录热词的最新命中 newestHit 与临期命中 urgentHit（days∈[0,2]，最临天数优先、平手取 iso 更新）。 */
import { KW_PAGES, PLATFORMS, kwBuild } from './kw.mjs';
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

/**
 * 组页「热门词推荐」：各平台词库先反查全池命中（复刻 shownNames 铁律），
 * 已命中词 seededShuffle(pid·推荐) 固定抽样直链最新详情页；
 * 不足 sampleCount 时从余词 seededShuffle(pid·补链) 补齐，兜底链平台页——直链数不依赖 cron 进度。
 * @param {string[]} platformIds 平台清单
 * @param {number} sampleCount 每平台抽样词数
 * @param {number} maxPlatforms 平台数上限（超限 seededShuffle('rec-platforms') 抽样，0=不限）
 * @returns {{ pid, name, words: {w, href, date}[] }[]}
 */
export function buildWordRecs(platformIds, sampleCount = 8, maxPlatforms = 0) {
  let pids = platformIds.filter(pid => PLATFORMS[pid] && PLATFORMS[pid].words);
  if (maxPlatforms && pids.length > maxPlatforms) {
    pids = seededShuffle(pids, 'rec-platforms').slice(0, maxPlatforms);
  }
  const pidSet = new Set(pids);
  const poolMap = new Map(pids.map(pid => [pid, PLATFORMS[pid].words]));
  const hitsByPid = new Map(pids.map(pid => [pid, {}]));
  for (const p of KW_PAGES) {
    if (!pidSet.has(p.platform)) continue;
    const pool = poolMap.get(p.platform);
    const shown = seededShuffle(kwBuild(p).names, p.slug + '·排序').slice(0, 12);
    const hits = hitsByPid.get(p.platform);
    for (const w of shown) if (pool.includes(w)) {
      const cur = hits[w];
      if (!cur || p.iso > cur.iso) hits[w] = { slug: p.slug, date: p.date };
    }
  }
  return pids.map(pid => {
    const pool = poolMap.get(pid);
    const hits = hitsByPid.get(pid);
    const hittable = pool.filter(w => hits[w]);
    const picked = seededShuffle(hittable, pid + '·推荐').slice(0, sampleCount).map(w => ({
      w,
      href: '/kw/' + hits[w].slug + '/',
      date: hits[w].date,
      fallback: false,
    }));
    /* 不足补齐：从未命中余词固定抽样，兜底链平台页（/kw/p/{pid}/） */
    if (picked.length < sampleCount) {
      const rest = pool.filter(w => !hits[w] && !picked.some(x => x.w === w));
      const fill = seededShuffle(rest, pid + '·补链').slice(0, sampleCount - picked.length)
        .map(w => ({ w, href: '/kw/p/' + pid + '/', date: null, fallback: true }));
      picked.push(...fill);
    }
    return { pid, name: PLATFORMS[pid].name, words: picked };
  }).filter(r => r.words.length > 0);
}
