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
  const { KW_PAGES, kwBuild } = await import('../src/data/kw.mjs');
  const { seededShuffle } = await import('../src/data/daily.mjs');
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
      // 反查链自检：直链目标 slug 必须确实展示该词（复刻重排+前12）
      const shown = (slug) => {
        const p = KW_PAGES.find(x => x.slug === slug);
        if (!p) return null;
        return seededShuffle(kwBuild(p).names, slug + '·排序').slice(0, 12);
      };
      for (const c of cards) {
        const m = c.href.match(/\/kw\/([^/]+)\/$/);
        if (!m) continue;
        const list = shown(m[1]);
        if (list && !list.includes(c.word)) badWord.push(c.word + '→' + c.href + '（反查链不一致）');
      }
      // 日报 JSON：各热词「就在这两天」状态（反查链同源判定）
      const urgentHit = {}, newestHit = {};
      for (const p of KW_PAGES) {
        const kw = kwBuild(p);
        const shown = seededShuffle(kw.names, p.slug + '·排序').slice(0, 12);
        for (const w of shown) {
          if (!hotSet.has(w)) continue;
          const cur = newestHit[w];
          if (!cur || p.iso > cur.iso) newestHit[w] = { slug: p.slug, iso: p.iso, date: p.date };
          if (kw.days >= 0 && kw.days <= 2) {
            const u = urgentHit[w];
            if (!u || kw.days < u.days || (kw.days === u.days && p.iso > u.iso)) urgentHit[w] = { slug: p.slug, days: kw.days };
          }
        }
      }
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
}
