/* title 长度审计：扫描 dist 全部页面 <title>，按展示宽度（CJK=1 全角，ASCII=0.5）统计，
   超 30 全角字符的页面按模板分组输出，供缩短模板用。exit 1 = 存在超长。 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const width = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0xff ? 1 : 0.5), 0);

const pages = [];
const walk = (rel) => {
  const d = path.join(ROOT, 'dist', rel);
  if (!fs.existsSync(d)) return;
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.isDirectory()) walk(path.join(rel, f.name));
    else if (f.name === 'index.html') {
      const t = fs.readFileSync(path.join(d, f.name), 'utf8').match(/<title>([^<]+)<\/title>/)?.[1];
      if (t) pages.push({ url: '/' + rel.replace(/\\/g, '/') + '/', title: t, w: width(t) });
    }
  }
};
walk('');

const over = pages.filter(p => p.w > 30);
/* kw 详情页 title 重复校验（同 title 多页=搜索同质化，红警） */
const seen = new Map();
for (const p of pages) if (p.url.includes('/kw/kw-')) (seen.get(p.title) || seen.set(p.title, []).get(p.title)).push(p.url);
const dups = [...seen.entries()].filter(([, l]) => l.length > 1);
console.log(`dist 页面: ${pages.length} | title 展示宽度中位: ${pages.map(p => p.w).sort((a, b) => a - b)[Math.floor(pages.length / 2)].toFixed(1)} | 超 30 全角: ${over.length} | kw 详情 title 重复: ${dups.reduce((s, [, l]) => s + l.length - 1, 0)}`);
for (const [t, l] of dups.slice(0, 5)) console.log('  ⚠ 重复: ' + l.length + ' 页 | ' + t.slice(0, 44));

/* 按模板分组：去掉日期数字与具体词后的模式归并（取前两段全角词做组键） */
/* 注：kw 详情 title 重复当前为警告项（87 例多为 gen 历史同文），fatal 化待同文消重任务 */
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
