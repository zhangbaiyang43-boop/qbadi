/* 日期专题聚合页（/kw/d/{iso}/）数据单点：
   按 iso 反查全量 KW_PAGES（kwAuto 经 kw.mjs 合并），薄内容红线：当日专题 < 3 不生成页。
   双入口：平台页日历绿点（≥3 的日期绿点直达聚合页）+ hub 卡「日期专题」区。 */
import { KW_PAGES, kwBuild, PLATFORMS, KW_GROUPS } from './kw.mjs';

const MIN_TOPICS = 3;

/** iso -> KW_PAGES 条目列表（仅带 iso 的日期专题） */
let _idx = null;
export function buildKwDateIndex() {
  if (_idx) return _idx;
  const m = new Map();
  for (const p of KW_PAGES) {
    if (!p.iso) continue;
    if (!m.has(p.iso)) m.set(p.iso, []);
    m.get(p.iso).push(p);
  }
  return (_idx = m);
}

/** 会生成聚合页的 iso 集合（当日专题 ≥ MIN_TOPICS），升序 */
export function datePageIsos() {
  return [...buildKwDateIndex().entries()]
    .filter(([, list]) => list.length >= MIN_TOPICS)
    .map(([iso]) => iso)
    .sort();
}

/** 日期聚合页规范 href */
export function dateHref(iso) {
  return '/kw/d/' + iso + '/';
}

/** 单个日期页数据：按平台名排序的条目 + 节日语境 + 中文日期（确定性，零编造） */
export function kwDateData(iso) {
  const list = buildKwDateIndex().get(iso) || [];
  const items = list.map(p => {
    const plat = PLATFORMS[p.platform] || {};
    const g = KW_GROUPS.find(g => g.platforms.includes(p.platform));
    return {
      slug: p.slug,
      dateCn: p.date,
      festival: p.festival || '',
      type: p.type,
      adjName: kwBuild(p).adjName,
      platId: p.platform,
      platName: plat.name || p.platform,
      groupId: g ? g.id : '',
      groupName: g ? g.name : '',
      count: kwBuild(p).names.length,
    };
  });
  items.sort((a, b) => a.platName.localeCompare(b.platName, 'zh') || (a.slug < b.slug ? -1 : 1));
  const festivals = [...new Set(list.map(p => p.festival).filter(Boolean))];
  const dateCn = (list[0] && list[0].date) || iso;
  const isos = datePageIsos();
  const pos = isos.indexOf(iso);
  return {
    iso,
    dateCn,
    festivals,
    items,
    total: items.length,
    prevIso: pos > 0 ? isos[pos - 1] : '',
    nextIso: pos >= 0 && pos < isos.length - 1 ? isos[pos + 1] : '',
  };
}
