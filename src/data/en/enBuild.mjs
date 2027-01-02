/* 英文分站构建器（/en/）：确定性生成（seededShuffle 同款种子体系，禁 Math.random）。
   页面单元 = {平台/主题, 形容词, 日期} → slug en-{key}-{YYYYMMDD}-{adj}-ideas。
   每页 names 取 12，seededShuffle(slug+'·排序') 与详情页渲染同源。 */
import { seededShuffle } from '../daily.mjs';
import { EN_PLATFORMS, EN_ADJS, EN_TYPES, EN_BABY_THEMES } from './enPlatforms.mjs';
import { EN_WORDS } from './enWordPools.mjs';
import { EN_BABY_WORDS } from './enBabyPools.mjs';
import { EN_BUSINESS } from './enBusiness.mjs';

export const EN_PER_PAGE = 12;
export const EN_MIN_POOL = 100;   /* 社交平台词库下限 */
export const EN_BABY_MIN_POOL = 60; /* baby 主题词库下限 */
export const EN_BUSINESS_MIN_POOL = 60; /* business niche 词库下限 */

const EN_KEYS = { ...EN_WORDS, ...EN_BABY_WORDS, ...EN_BUSINESS };
const META = {
  instagram: EN_PLATFORMS.instagram, tiktok: EN_PLATFORMS.tiktok, discord: EN_PLATFORMS.discord,
  reddit: EN_PLATFORMS.reddit, snapchat: EN_PLATFORMS.snapchat, steam: EN_PLATFORMS.steam,
  ...EN_BABY_THEMES,
  ...EN_BUSINESS,
};

/* key -> 词条全池（确定性顺序：池原序），business 池为 {words,...} 对象需解包；允许词内空格（business Title Case） */
export function enPool(key) {
  const raw = EN_KEYS[key];
  const list = Array.isArray(raw) ? raw : (raw?.words || []);
  return list.filter(w => /^[a-zA-Z][a-zA-Z -]*$/.test(w) && w.length <= (META[key]?.maxLen || 20));
}

/* 词条展示名：社交平台小写，baby/business 原样 */
export function enDisplayName(key, word) {
  return EN_WORDS[key] ? word.toLowerCase() : word;
}

/** 单页数据：12 个名字 + 平台/主题元信息。ISO 日期确定性。 */
export function enBuild(key, adj, iso) {
  const meta = META[key];
  if (!meta) return null;
  const pool = enPool(key);
  if (!pool.length || !EN_ADJS[adj]) return null;
  const slug = `en-${key}-${iso.replace(/-/g, '')}-${adj}-ideas`;
  const names = seededShuffle(pool, slug + '·排序').slice(0, EN_PER_PAGE).map(w => enDisplayName(key, w));
  return {
    slug,
    key,
    kind: EN_WORDS[key] ? 'social' : (EN_BABY_WORDS[key] ? 'baby' : 'business'),
    platName: meta.name,
    catDesc: meta.catDesc,
    tip: meta.tip,
    adj,
    adjName: EN_ADJS[adj].name,
    blurb: EN_ADJS[adj].blurb,
    typeName: EN_WORDS[key] ? (EN_TYPES[key] || 'usernames') : (EN_BABY_WORDS[key] ? 'baby names' : 'business names'),
    iso,
    dateCn: iso,
    names,
    poolSize: pool.length,
  };
}

/** 未来 N 天 × keys × adjs 的日期矩阵（cron 推进用；游标态后续接 enAuto.json） */
export function enDays(days, keys, adjs) {
  const out = [];
  const base = new Date(Date.now() + 8 * 3600 * 1000);
  for (let off = 0; off < days; off++) {
    const d = new Date(base.getTime() + off * 86400000);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    for (const k of keys) for (const a of adjs) {
      const b = enBuild(k, a, iso);
      if (b) out.push(b);
    }
  }
  return out;
}
