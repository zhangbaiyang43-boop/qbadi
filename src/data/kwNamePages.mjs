/* kw 词级长尾页（/name/{词}/）数据单点：
   反查索引复刻 shownNames 铁律（seededShuffle(slug·排序).slice(0,12)），
   逐页记录词的命中列表；薄内容红线：反查 < minLinks 条的词不生成页。 */
import { KW_PAGES, kwBuild, PLATFORMS, KW_GROUPS } from './kw.mjs';
import { datePageIsos, dateHref } from './kwDatePages.mjs';
import { seededShuffle } from './daily.mjs';
import { allNames, isSingle } from './index.mjs';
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

/** 全站会生成的 /name/ slug 集合（老站词 ∪ kw 反查≥3 词）——相关词推荐只链这些，防死链 */
let _slugSet = null;
export function buildNameSlugSet() {
  if (_slugSet) return _slugSet;
  const s = new Set(allNames().filter(x => !isSingle(x.cat.id)).map(x => x.name));
  for (const [w, list] of buildKwNameIndexCache()) if (list.length >= 3) s.add(w);
  return (_slugSet = s);
}

const KW_COMBOS = [
  (w, p) => `把「${w}」当${p}的签名用：复制后直接贴进资料卡，比长句签名更醒目，换头像时一起换成功率更高。`,
  (w, p) => `「${w}」+ 表情组合：先复制名字，再挑一个贴合字义的 emoji 放在后面，${p}上辨识度立刻高一档。`,
  (w, p) => `用「${w}」做${p}文集/收藏夹标题：内容主题跟着名字走，关注你的人一眼就知道这个账号在更新什么。`,
  (w, p) => `ID 气场改写：在「${w}」前后各加一个冷僻符号（如 · 、〆、°），字号不变气场翻倍，适合${p}竞技类账号。`,
  (w, p) => `情侣名拆字：如果「${w}」是两个字，拆成一人一字再各补一个字，就是一对低调的同款情侣名。`,
  (w, p) => `谐音梗延展：用「${w}」的读音接一句口头禅当${p}签名，名字本体保持干净，梗放在签名里不抢戏。`,
  (w, p) => `繁体异体变体：把「${w}」里笔画少的字换成繁体或异体写法，外观更古典，注意${p}个别场景显示不全再换回。`,
  (w, p) => `英文名配对：给「${w}」配一个首字母或含义呼应的英文小名，中英双卡在${p}资料页交替使用。`,
];

/* en 平台英文词专属玩法（建议型零编造） */
const EN_COMBOS = [
  (w, p) => `Case variants: try ${w.toLowerCase()} / ${titleCase(w)} / ${w.toUpperCase()} — pick the casing that reads best as a ${p} ID, then keep it consistent across platforms.`,
  (w, p) => `Underscore or hyphen: ${w.toLowerCase()} reads cleaner, ${w.toLowerCase().replace(/\s+/g,'_')} feels more "username", ${w.toLowerCase().replace(/\s+/g,'-')} more "brand" — choose by the vibe you want on ${p}.`,
  (w, p) => `Initials shortcut: take the first letters of "${w}" as a compact handle, and keep the full "${w}" in your ${p} bio so friends can still find you.`,
  (w, p) => `Double-meaning twist: "${w}" carries a mood on its own — pair it with a short Chinese line in your ${p} bio to translate the vibe without over-explaining.`,
  (w, p) => `Number dressing: swapping one letter with a look-alike digit changes the shape of "${w}" without changing how it sounds — test readability on ${p} before settling.`,
  (w, p) => `Emoji pairing: put one emoji that echoes "${w}"'s mood right after it, so the ${p} profile stays minimal yet memorable.`,
  (w, p) => `Signature reuse: "${w}" is short enough for a ${p} signature line — copy it there when the nickname field is taken by something else.`,
  (w, p) => `Cross-platform lock: register "${w}" on ${p} first, then reuse the exact same casing elsewhere so search engines and friends both match it to you.`,
];
function titleCase(w){ return w.replace(/\b[a-z]/g, c => c.toUpperCase()); }

/** EN 玩法（导出供老站 en 分类页复用） */
export function enCombos(word, p) {
  const isEn = /^[a-zA-Z\s]+$/.test(word);
  return isEn ? seededShuffle(EN_COMBOS, word + '·玩法·en').slice(0, 4).map(f => f(word, p)) : [];
}

/**
 * 词页加厚数据：同平台相关词 8（只链已有页面）+ 追更日历 months（词的命中日期绿点直链）。
 * 确定性：相关词 seededShuffle(word·相关)；玩法 seededShuffle(word·玩法)；日历锚月 = 最新命中月，前 1 后 3。
 */
export function kwNameExtras(word, pid) {
  const idx = buildKwNameIndexCache();
  const links = idx.get(word) || [];
  const slugs = buildNameSlugSet();
  const pool = ((PLATFORMS[pid] && PLATFORMS[pid].words) || []).filter(w => w !== word && slugs.has(w) && (idx.get(w) || []).length > 0);
  const related = seededShuffle([...new Set(pool)], word + '·相关').slice(0, 8).map(w => ({ w, hits: idx.get(w).length }));
  const isEn = /^[a-zA-Z\s]+$/.test(word);
  const combos = seededShuffle(isEn ? EN_COMBOS : KW_COMBOS, word + '·玩法' + (isEn ? '·en' : '')).slice(0, 4).map(f => f(word, (PLATFORMS[pid] && PLATFORMS[pid].name) || pid));
  /* 日历：锚月 = 最新命中的月份；范围前 1 后 3 */
  const byIso = {};
  for (const l of links) (byIso[l.iso] = byIso[l.iso] || []).push(l);
  const months = [];
  if (links.length) {
    const latest = links[0].iso; // 'YYYY-MM-DD'
    const Y = +latest.slice(0, 4), M = +latest.slice(5, 7) - 1;
    for (let off = -1; off <= 3; off++) {
      const d0 = new Date(Y, M + off, 1);
      const y = d0.getFullYear(), m = d0.getMonth() + 1;
      const fw = (new Date(y, m - 1, 1).getDay() + 6) % 7;
      const dim = new Date(y, m, 0).getDate();
      const cells = [...Array(fw).fill(null)];
      for (let d = 1; d <= dim; d++) {
        const iso = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        const hits = byIso[iso];
        /* 绿点直达：日期聚合页（≥3）优先，否则第一个命中 slug */
        const dHref = datePageIsos().includes(iso) ? dateHref(iso) : '';
        cells.push(hits ? { d, n: hits.length, href: dHref || '/kw/' + hits[0].slug + '/', tip: iso + '：含「' + word + '」' + hits.length + ' 期' } : { d, n: 0 });
      }
      months.push({ y, m, label: y + ' 年 ' + m + ' 月', cells });
    }
  }
  return { related, combos, months };
}



let _cache = null;
function buildKwNameIndexCache() { return _cache || (_cache = buildKwNameIndex()); }
