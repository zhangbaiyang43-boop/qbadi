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

/* 5) title 长度门禁（>30 全角字符即失败，展示不被搜索截断） */
try {
  const out = execSync('node scripts/audit-titles.mjs', { cwd: ROOT, stdio: 'pipe' }).toString().trim().split('\n')[0];
  ok('title 长度门禁：' + out);
} catch (e) {
  fail('title 超长（>30 全角）\\n' + e.stdout?.toString());
}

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


/* 快照：单一文件 reports/expand-baseline.json 同时存分组数字 + 全量 slug 清单 */
const collectSlugs = () => {
  const groups = {};
  const walk = (rel) => {
    const d = path.join(ROOT, 'dist', rel);
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(path.join(rel, f.name));
      else if (f.name === 'index.html') {
        const g = rel.split(/[\\/]/)[0];
        (groups[g] = groups[g] || []).push('/' + rel.replace(/\\/g, '/') + '/');
      }
    }
  };
  walk('');
  for (const g of Object.keys(groups)) groups[g].sort();
  const total = Object.values(groups).reduce((s, u) => s + u.length, 0);
  return { total, groups, at: new Date().toISOString() };
};

const snap = collectSlugs();
const total = snap.total;
const groups = Object.fromEntries(Object.entries(snap.groups).map(([g, u]) => [g, u.length]));
console.log('\n—— 页面数 ——');
console.log(`dist 总页: ${total}`);
for (const [g, n] of Object.entries(groups)) console.log(`  /${g}/: ${n}`);

const BL = path.join(ROOT, 'reports', 'expand-baseline.json');
const wantDiff = process.argv.includes('--diff');
const wantJson = process.argv.includes('--json');
if (wantDiff && process.argv.includes('--baseline')) {
  const cur = collectSlugs();
  fs.writeFileSync(BL, JSON.stringify(cur, null, 2));
  console.log(`\n📌 快照已记录 reports/expand-baseline.json（${cur.total} 页，含 URL 清单）`);
} else if (wantDiff && fs.existsSync(BL)) {
  const prev = JSON.parse(fs.readFileSync(BL, 'utf8'));
  const cur = collectSlugs();
  const prevSet = new Set(Object.values(prev.groups).flat());
  const curSet = new Set(Object.values(cur.groups).flat());
  const added = [...curSet].filter(u => !prevSet.has(u)).sort();
  const lost = [...prevSet].filter(u => !curSet.has(u)).sort();
  console.log(`\n—— 对比（${prev.at.slice(0, 16)}，${prev.total} 页 → ${cur.total} 页）——`);
  console.log(`新增 ${added.length} 页 / 消失 ${lost.length} 页`);
  for (const [g] of Object.entries(cur.groups)) {
    const d = cur.groups[g].length - (prev.groups[g] ? prev.groups[g].length : 0);
    if (d !== 0) console.log(`  /${g}/: ${d >= 0 ? '+' : ''}${d}`);
  }
  if (added.length) {
    console.log('【新增】');
    for (const u of added.slice(0, 50)) console.log('  +' + u);
    if (added.length > 50) console.log(`  …还有 ${added.length - 50} 条`);
  }
  if (lost.length) {
    console.log('🔴【消失页——红警，检查是否有页面意外丢失】');
    for (const u of lost.slice(0, 50)) console.log('  -' + u);
    if (lost.length > 50) console.log(`  …还有 ${lost.length - 50} 条`);
    process.exitCode = 1;
  } else {
    console.log('✅ 无页面丢失');
  }
  if (wantJson) console.log('\n__JSON__' + JSON.stringify({ total: cur.total, added: added.length, lost: lost.length, addedUrls: added, lostUrls: lost, at: cur.at }));
  fs.writeFileSync(BL, JSON.stringify(cur, null, 2));
} else if (wantDiff) {
  const cur = collectSlugs();
  fs.writeFileSync(BL, JSON.stringify(cur, null, 2));
  console.log('\nℹ️ 无旧快照，已记录本次；下次 --diff 即对比');
}

if (wantJson && !wantDiff) {
  console.log('\n__JSON__' + JSON.stringify({ total, groups, ok: process.exitCode !== 1, at: new Date().toISOString() }));
}

if (!adOk) process.exitCode = 1;

/* —— --hotword：热词卡词-页一致性校验（不一致即 exit 1）——
   复刻 [slug].astro 渲染语义：kwBuild → seededShuffle(slug·排序) → 前 12；
   再核对 dist 组页里每张热词卡的直链目标页真的包含该词。 */
if (process.argv.includes('--hotword')) {
  const { KW_PAGES } = await import('../src/data/kw.mjs');
  const { shownNames, buildHotIndex, buildWordRecs } = await import('../src/data/kwHot.mjs');
  const { default: ETYM } = await import('../src/data/etymologies.mjs');
  const { HOT_WORDS } = await import('../src/data/hotWords.mjs');
  const hotSet = new Set(HOT_WORDS);
  const groupAstro = path.join(ROOT, 'dist/kw/g/english/index.html');
  if (!fs.existsSync(groupAstro)) {
    fail('--hotword: dist/kw/g/english/index.html 不存在（先构建）');
  } else {
    const html = fs.readFileSync(groupAstro, 'utf8');
    const cards = [...html.matchAll(/<a class="cat" href="([^"]+)"[^>]*>\s*<div class="nm"[^>]*>([^<]+)<\/div>/g)]
      .map(m => ({ href: m[1], word: m[2] }))
      .filter(c => hotSet.has(c.word));
    if (!cards.length) {
      fail('--hotword: 组页无热词卡（渲染回归？）');
    } else {
      const badLink = [];
      const badWord = [];
      for (const c of cards) {
        const target = path.join(ROOT, 'dist', c.href.replace(/^\//, ''), 'index.html');
        if (!fs.existsSync(target)) { badLink.push(c.word + '→' + c.href); continue; }
        const t = fs.readFileSync(target, 'utf8');
        if (!t.includes(c.word)) badWord.push(c.word + '→' + c.href);
      }
      // 反查链自检：直链目标 slug 必须确实展示该词（共享 shownNames，与 [slug].astro 同源）
      for (const c of cards) {
        const m = c.href.match(/\/kw\/([^/]+)\/$/);
        if (!m) continue;
        const list = shownNames(m[1]);
        if (list && !list.includes(c.word)) badWord.push(c.word + '→' + c.href + '（反查链不一致）');
      }
      // 日报 JSON：各热词「就在这两天」状态（共享 buildHotIndex，与组页渲染同一实现）
      const { newestHit, urgentHit } = buildHotIndex(hotSet);
      const hotStatus = cards.map(c => {
        const w = c.word;
        const m = c.href.match(/\/kw\/([^/]+)\/$/);
        const u = urgentHit[w];
        return { word: w, urgent: !!(u && m && u.slug === m[1]), hitDate: newestHit[w] ? newestHit[w].date : null, href: c.href };
      });
      const hotMissEtym = HOT_WORDS.filter(w => !ETYM[w]);
      if (badLink.length) fail('--hotword 死链: ' + badLink.join(', '));
      if (badWord.length) fail('--hotword 词-页不一致: ' + badWord.join(', '));
      if (hotMissEtym.length) fail('--hotword 热词缺词源: ' + hotMissEtym.join(', '));
      if (process.exitCode !== 1) console.log(`✅ 热词一致性校验通过：${cards.length} 卡，直链全部有效且目标页含词`);
      if (process.argv.includes('--json')) console.log('__JSON__' + JSON.stringify({ hotword: { cards: cards.length, urgent: hotStatus.filter(s => s.urgent).length, badLink: badLink.length, badWord: badWord.length, missingEtym: hotMissEtym.length, ok: process.exitCode !== 1, words: hotStatus } }));
    }
  }

  /* —— 组页热门词推荐校验（xiaoshuo/xiaohai/qiye）：与组页同一 buildWordRecs 复算，
        死链 / 目标页不含词 / 组页缺该直链，任一即红警 —— */
  const { KW_GROUPS } = await import('../src/data/kw.mjs');
  const recBadLink = [];
  const recBadWord = [];
  const recMissing = [];
  let recTotal = 0;
  for (const g of KW_GROUPS.filter(x => ['xiaoshuo', 'xiaohai', 'qiye'].includes(x.id))) {
    const gFile = path.join(ROOT, 'dist/kw/g/' + g.id + '/index.html');
    if (!fs.existsSync(gFile)) { recBadLink.push(g.id + ' 组页不存在'); continue; }
    const html = fs.readFileSync(gFile, 'utf8');
    const recs = buildWordRecs(g.platforms, 8, g.id === 'qiye' ? 10 : 0);
    for (const r of recs) for (const x of r.words) {
      recTotal++;
      const target = path.join(ROOT, 'dist', x.href.replace(/^\//, ''), 'index.html');
      if (!fs.existsSync(target)) { recBadLink.push(x.w + '→' + x.href); continue; }
      if (x.href.startsWith('/kw/kw-')) {
        const m = x.href.match(/\/kw\/([^/]+)\/$/);
        const list = m ? shownNames(m[1]) : null;
        if (!list || !list.includes(x.w)) recBadWord.push(x.w + '→' + x.href + '（反查链不一致）');
        else if (!html.includes('href="' + x.href + '"')) recMissing.push(g.id + ':' + x.w);
      }
    }
    /* 组页里所有 /kw/kw-* 直链必须 ⊆ 复算集合——多出来的（注入幽灵/换锚失效）即红警 */
    const computed = new Set(recs.flatMap(r => r.words.map(x => x.href)));
    for (const m of html.matchAll(/href="(\/kw\/kw-[^/"]+\/)"/g)) {
      if (!computed.has(m[1])) recBadLink.push(g.id + ' 组页含未授权直链: ' + m[1]);
    }
  }
  if (recTotal === 0) fail('--hotword: 三组热门词推荐 0 条（渲染回归？）');
  if (recBadLink.length) fail('--hotword 推荐死链: ' + recBadLink.join(', '));
  if (recBadWord.length) fail('--hotword 推荐词-页不一致: ' + recBadWord.join(', '));
  if (recMissing.length) fail('--hotword 组页缺推荐链接: ' + recMissing.join(', '));
  if (process.exitCode !== 1 && recTotal > 0) console.log(`✅ 热门词推荐校验通过：${recTotal} 条直链，死链/词-页不一致/组页缺失均为 0`);
  if (process.argv.includes('--json')) console.log('__JSON__' + JSON.stringify({ wordRecs: { total: recTotal, badLink: recBadLink.length, badWord: recBadWord.length, missing: recMissing.length, ok: process.exitCode !== 1 } }));
}
