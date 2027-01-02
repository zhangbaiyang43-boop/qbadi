/* /en/ 页面数据单点：读 src/data/en/enAuto.json（gen-en-daily.mjs 产出，游标态在同脚本 reports/en-auto-state.json）
   → EN_PAGES（enBuild 补全 names 等）→ 日期索引（薄页红线 >=3：/en/daily/{iso}/）。
   URL 口径：/en/{category}/{key}/{iso}/ ；日聚合 /en/daily/{iso}/ 。 */
import fs from 'node:fs';
import path from 'node:path';
import { enBuild } from './enBuild.mjs';
import { EN_PLATFORMS, EN_BABY_THEMES } from './enPlatforms.mjs';
import { EN_BUSINESS } from './enBusiness.mjs';

export const EN_MIN_TOPICS = 3; /* 薄页红线：当日专题 <3 不生成日聚合页 */

const AUTO = path.resolve(process.cwd(), 'src/data/en/enAuto.json');
let _entries = [];
if (fs.existsSync(AUTO)) {
  try {
    _entries = JSON.parse(fs.readFileSync(AUTO, 'utf8'));
  } catch (e) {
    console.warn('enAuto.json 解析失败，跳过 /en/ 自动页:', e.message);
  }
} else {
  console.warn('enAuto.json 不存在，/en/ 自动页为空:', AUTO);
}

export function enCategory(key) {
  return EN_PLATFORMS[key] ? 'social' : (EN_BABY_THEMES[key] ? 'baby' : (EN_BUSINESS[key] ? 'business' : ''));
}

export function enPageHref(p) {
  return `/en/${enCategory(p.key)}/${p.key}/${p.iso}/`;
}

/** EN_PAGES：每条含 enBuild 全部字段 + category/href */
export const EN_PAGES = _entries
  .map(e => {
    const b = enBuild(e.key, e.adj, e.iso);
    if (!b) return null;
    const category = enCategory(e.key);
    if (!category) return null;
    return { ...b, slug: e.slug, category, href: `/en/${category}/${e.key}/${e.iso}/` };
  })
  .filter(Boolean)
  .sort((a, b) => a.iso.localeCompare(b.iso) || a.key.localeCompare(b.key));

/** iso -> 页面列表 */
export function enDateIndex() {
  const m = new Map();
  for (const p of EN_PAGES) {
    if (!m.has(p.iso)) m.set(p.iso, []);
    m.get(p.iso).push(p);
  }
  return m;
}

/** 会生成 /en/daily/ 页的 iso（>= EN_MIN_TOPICS），升序 */
export function enDateIsos() {
  return [...enDateIndex().entries()].filter(([, l]) => l.length >= EN_MIN_TOPICS).map(([iso]) => iso).sort();
}

export function enDateHref(iso) {
  return '/en/daily/' + iso + '/';
}

export function enDateData(iso) {
  const items = (enDateIndex().get(iso) || []).slice().sort((a, b) => a.key.localeCompare(b.key));
  const isos = enDateIsos();
  const pos = isos.indexOf(iso);
  return {
    iso,
    items,
    total: items.length,
    prevIso: pos > 0 ? isos[pos - 1] : '',
    nextIso: pos >= 0 && pos < isos.length - 1 ? isos[pos + 1] : '',
  };
}

/** 英文长日期（UTC 安全，确定性） */
export function enLongDate(iso) {
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
