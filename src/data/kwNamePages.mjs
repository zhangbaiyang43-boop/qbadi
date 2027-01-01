/* kw 词级长尾页（/name/{词}/）数据单点：
   反查索引复刻 shownNames 铁律（seededShuffle(slug·排序).slice(0,12)），
   逐页记录词的命中列表；薄内容红线：反查 < minLinks 条的词不生成页。 */
import { KW_PAGES, kwBuild } from './kw.mjs';
import { seededShuffle } from './daily.mjs';
import CHAR_MEANINGS from './charMeanings.mjs';

/** word -> [{slug, date, iso, platform, type, adj}] 按 iso 倒序（最新在前） */
export function buildKwNameIndex() {
  const idx = new Map();
  for (const p of KW_PAGES) {
    const shown = seededShuffle(kwBuild(p).names, p.slug + '·排序').slice(0, 12);
    for (const w of shown) {
      if (!idx.has(w)) idx.set(w, []);
      const list = idx.get(w);
      if (!list.some(x => x.slug === p.slug)) list.push({ slug: p.slug, date: p.date, iso: p.iso, platform: p.platform, type: p.type, adj: p.adj });
    }
  }
  for (const list of idx.values()) list.sort((a, b) => (b.iso || '').localeCompare(a.iso || ''));
  return idx;
}

/** 单词页数据：逐字释义（仅用字典实义，零编造）+ 反查列表 */
export function kwNameData(word) {
  const links = buildKwNameIndexCache().get(word) || [];
  const chars = [...new Set([...word])].map(c => ({ char: c, meaning: CHAR_MEANINGS[c] || '' })).filter(x => x.meaning);
  return { links, chars };
}

let _cache = null;
function buildKwNameIndexCache() { return _cache || (_cache = buildKwNameIndex()); }
