/* check:expand — 扩容一键自检：字符门禁 + 覆盖率门禁 + 广告密度 + 页面数对比
   用法：npm run build 先跑一次，然后 node scripts/check-expand.mjs
   也可 node scripts/check-expand.mjs --baseline 30 记录本次为基线（写入 reports/expand-baseline.json）
   输出：各门禁结果 + 与基线相比的页面增减明细（按 /kw/ /name/ /daily/ 等目录分组） */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const fail = (msg) => { console.error('✗ ' + msg); process.exitCode = 1; };
const ok = (msg) => console.log('✅ ' + msg);

/* 1) 字符门禁（缺字即失败，直接复用 check-chars 的退出码） */
try {
  execSync('node scripts/check-chars.mjs', { cwd: ROOT, stdio: 'pipe' });
  ok('字符门禁：全站用字齐全');
} catch (e) {
  fail('字符门禁：存在缺字\n' + e.stdout?.toString());
}

/* 2) 覆盖率门禁（中文首字 + 词源 80/80） */
try {
  const out = execSync('node scripts/check-meanings-coverage.mjs', { cwd: ROOT, stdio: 'pipe' }).toString().trim();
  ok('覆盖率门禁：' + out.replace('✅ 覆盖率门禁通过：', ''));
} catch (e) {
  fail('覆盖率门禁失败\n' + e.stdout?.toString());
}

/* 3) 广告密度红线 */
let adOk = true;
try {
  const out = execSync('node scripts/ad-audit.mjs', { cwd: ROOT, stdio: 'pipe' }).toString();
  adOk = !out.includes('❌');
  adOk ? ok('广告密度：无页面超过 30% 红线') : fail('广告密度超标\n' + out);
} catch (e) { fail('广告密度审计运行失败'); }

/* 4) 页面数统计 + 与基线对比 */
const countPages = (prefix) => {
  const dir = path.join(ROOT, 'dist', prefix);
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.isDirectory()) walk(path.join(d, f.name));
    else if (f.name === 'index.html') n++;
  } };
  walk(dir);
  return n;
};
const total = countPages('');
const groups = {};
for (const g of ['kw', 'name', 'daily', 'cat', 'topic', 'topics']) groups[g] = countPages(g);
console.log('\n—— 页面数 ——');
console.log(`dist 总页: ${total}`);
for (const [g, n] of Object.entries(groups)) console.log(`  /${g}/: ${n}`);

const BL = path.join(ROOT, 'reports', 'expand-baseline.json');
if (process.argv.includes('--baseline')) {
  fs.writeFileSync(BL, JSON.stringify({ total, groups, at: new Date().toISOString() }, null, 2));
  console.log('\n📌 已记录为基线 reports/expand-baseline.json');
} else if (fs.existsSync(BL)) {
  const bl = JSON.parse(fs.readFileSync(BL, 'utf8'));
  console.log(`\n—— 对比基线（${bl.at.slice(0, 16)}，总 ${bl.total}）——`);
  const diff = total - bl.total;
  console.log(`总页: ${bl.total} → ${total}（${diff >= 0 ? '+' : ''}${diff}）`);
  let any = false;
  for (const [g, n] of Object.entries(groups)) {
    const d = n - (bl.groups[g] || 0);
    if (d !== 0) { any = true; console.log(`  /${g}/: ${bl.groups[g] || 0} → ${n}（${d >= 0 ? '+' : ''}${d}）`); }
  }
  if (!any) console.log('  各分组无变化');
} else {
  console.log('\nℹ️ 无基线。记录基线：node scripts/check-expand.mjs --baseline');
}

if (!adOk) process.exitCode = 1;
