/* title 长度审计：扫描 dist 全部页面 <title>，按展示宽度（CJK=1 全角，ASCII=0.5）统计，
   超 30 全角字符的页面按模板分组输出，供缩短模板用。exit 1 = 存在超长。 */
import fs from 'node:fs';
import path from 'node:path';
import { pushHistory } from './quality-schema.mjs';

const ROOT = path.resolve(process.env.QUALITY_ROOT || path.join(import.meta.dirname, '..'));
const width = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0xff ? 1 : 0.5), 0);

const pages = [];
const walk = (rel) => {
  const d = path.join(ROOT, 'dist', rel);
  if (!fs.existsSync(d)) return;
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.isDirectory()) walk(path.join(rel, f.name));
    else if (f.name === 'index.html') {
      const html = fs.readFileSync(path.join(d, f.name), 'utf8');
      const t = html.match(/<title>([^<]+)<\/title>/)?.[1];
      const dm = html.match(/<meta name="description" content="([^"]*)"/);
      if (t) pages.push({ url: '/' + rel.replace(/\\/g, '/') + '/', title: t, w: width(t), desc: dm ? dm[1] : null, descWidth: dm ? width(dm[1]) : 0 });
    }
  }
};
walk('');

const over = pages.filter(p => p.w > 30);
/* kw 详情页 title 重复校验（同 title 多页=搜索同质化，红警） */
const seen = new Map();
for (const p of pages) if (p.url.includes('/kw/kw-')) (seen.get(p.title) || seen.set(p.title, []).get(p.title)).push(p.url);
const dups = [...seen.entries()].filter(([, l]) => l.length > 1);
/* meta description 重复校验（全站，非 kw 区已核 0 重复）：同 desc 多页=搜索同质化，红警 */
const dSeen = new Map();
for (const p of pages) if (p.desc) (dSeen.get(p.desc) || dSeen.set(p.desc, []).get(p.desc)).push(p.url);
const dDups = [...dSeen.entries()].filter(([, l]) => l.length > 1);
/* meta description 长度门禁：>75 全角会被搜索引擎截断 */
const DESC_MAX = 75;
const dOver = pages.filter(p => p.desc && p.descWidth > DESC_MAX);
const tws = pages.map(p => p.w).sort((a, b) => a - b);
const dws = pages.filter(p => p.desc && p.descWidth > 0).map(p => p.descWidth).sort((a, b) => a - b);
const dist = (arr) => ({ max: arr.length ? +arr[arr.length - 1].toFixed(1) : 0, median: arr.length ? +arr[Math.floor(arr.length / 2)].toFixed(1) : 0 });

/* 质量清单固化：reports/title-quality.json（四项门禁状态+宽度分布+历史轨迹+时间戳），供 check-expand/日报消费 */
const counts = { titleOver: over.length, titleDup: dups.reduce((s, [, l]) => s + l.length - 1, 0), descDup: dDups.reduce((s, [, l]) => s + l.length - 1, 0), descOver: dOver.length };
const QPATH = path.join(ROOT, 'reports', 'title-quality.json');
/* 历史轨迹：读旧文件（无 history 则从旧快照合成一条），push 当前快照，保留最近 30 条；
   --no-history 测试参数：不读旧文件不追加，history 仅含当前快照（fixture 隔离，防测试污染生产轨迹） */
const NO_HISTORY = process.argv.includes('--no-history');
let oldHist = [];
try {
  if (!NO_HISTORY) {
    const old = JSON.parse(fs.readFileSync(QPATH, 'utf-8'));
    oldHist = old.history?.length ? old.history : (old.generatedAt ? [{ at: old.generatedAt, allGreen: !!old.allGreen, counts: old.gates ? { titleOver: old.gates.titleOver.count, titleDup: old.gates.titleDup.count, descDup: old.gates.descDup.count, descOver: old.gates.descOver.count } : { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }] : []);
  }
} catch { /* 首次运行无旧文件 */ }
const quality = {
  generatedAt: new Date().toISOString(),
  pages: pages.length,
  gates: {
    titleOver: { count: over.length, max: 30, ok: over.length === 0 },
    titleDup: { count: counts.titleDup, groups: dups.length, ok: dups.length === 0 },
    descDup: { count: counts.descDup, groups: dDups.length, ok: dDups.length === 0 },
    descOver: { count: dOver.length, max: DESC_MAX, ok: dOver.length === 0 },
  },
  dist: { titleWidth: dist(tws), descWidth: dist(dws) },
  allGreen: over.length === 0 && dups.length === 0 && dDups.length === 0 && dOver.length === 0,
};
quality.history = pushHistory(oldHist, { at: quality.generatedAt, allGreen: quality.allGreen, counts, pages: pages.length });
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(QPATH, JSON.stringify(quality, null, 2));
console.log(`📌 质量清单已写入 reports/title-quality.json（allGreen=${quality.allGreen}，history ${quality.history.length} 条）`);

console.log(`dist 页面: ${pages.length} | title 展示宽度中位: ${dist(tws).median} | 超 30 全角: ${over.length} | kw 详情 title 重复: ${quality.gates.titleDup.count}`);
if (dups.length) {
  console.error(`🚨 kw 详情 title 重复 ${quality.gates.titleDup.count} 例（${dups.length} 组）：搜索同质化，禁止发布`);
  for (const [t, l] of dups.slice(0, 10)) console.error('  🚨 重复: ' + l.length + ' 页 | ' + t.slice(0, 44));
  process.exit(1);
}
console.log(`meta description 重复: ${quality.gates.descDup.count} 例（${dDups.length} 组）`);
if (dDups.length) {
  console.error('🚨 meta description 重复：搜索同质化，禁止发布');
  for (const [t, l] of dDups.slice(0, 10)) console.error('  🚨 重复: ' + l.length + ' 页 | ' + t.slice(0, 50) + ' | 如 ' + l[0] + ' / ' + l[1]);
  process.exit(1);
}
console.log(`meta description 宽度: 最大 ${dist(dws).max} | 中位 ${dist(dws).median} | 超 ${DESC_MAX} 全角: ${dOver.length}`);
if (dOver.length) {
  console.error(`🚨 meta description 超 ${DESC_MAX} 全角 ${dOver.length} 页：SERP 截断，禁止发布`);
  for (const p of dOver.slice(0, 10)) console.error('  🚨 ' + p.descWidth.toFixed(1) + ' | ' + p.url + ' | ' + p.desc.slice(0, 40));
  process.exit(1);
}

/* 按模板分组：去掉日期数字与具体词后的模式归并（取前两段全角词做组键） */
/* 注：kw 详情 title 重复已 fatal 化（exit 1）；防再生成由 gen-kw-daily comboSeen 组合去重兜底 */
const groups = {};
for (const p of over) {
  const key = p.title.replace(/\d{4}年\d{1,2}月\d{1,2}日/, '{日期}').replace(/\d+/, '{N}');
  (groups[key] = groups[key] || []).push(p);
}
const sorted = Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
for (const [k, list] of sorted) {
  const max = Math.max(...list.map(p => p.w));
  console.log(`[${list.length}] 最宽 ${max.toFixed(1)} | ${k.slice(0, 56)}`);
  console.log('    例: ' + list[0].title);
}
for (const p of over.slice(0, 5)) console.log('  … ' + p.url.slice(0, 50) + ' ' + p.w.toFixed(1));
if (over.length) process.exitCode = 1;
else console.log('✅ 全站 title ≤ 30 全角字符');
