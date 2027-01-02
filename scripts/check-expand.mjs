/* check:expand — 扩容一键自检：字符门禁 + 覆盖率门禁 + 广告密度 + 页面数对比
   用法：npm run build 先跑一次，然后 node scripts/check-expand.mjs
   也可 node scripts/check-expand.mjs --baseline 30 记录本次为基线（写入 reports/expand-baseline.json）
   输出：各门禁结果 + 与基线相比的页面增减明细（按 /kw/ /name/ /daily/ 等目录分组） */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { validateQuality } from './quality-schema.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const fail = (msg) => { console.error('✗ ' + msg); process.exitCode = 1; };
const ok = (msg) => console.log('✅ ' + msg);

/* 0) safeCut 单测（含负向 monkey-patch 回退硬截）+ 质量清单结构校验单测，失败输出全文并 exit 1 */
try {
  const out = execSync('node scripts/test-safeCut.mjs && node scripts/test-quality-schema.mjs && node scripts/test-quality-e2e.mjs && node scripts/test-gates-e2e.mjs && node scripts/en-selfcheck.mjs', { cwd: ROOT, stdio: 'pipe' }).toString().trim();
  ok('safeCut/质量清单单测：' + out.split('\n').pop());
} catch (e) {
  fail('单测失败\n' + (e.stdout?.toString() || '') + (e.stderr?.toString() || ''));
}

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
  /* 质量清单消费：reports/title-quality.json 结构完整性校验（共享 quality-schema 单点）+ 日报侧展示 */
  const q = JSON.parse(fs.readFileSync(path.join(ROOT, 'reports', 'title-quality.json'), 'utf-8'));
  const qErr = validateQuality(q);
  if (qErr) {
    fail(`title-quality.json 结构不完整（${qErr}）`);
  } else {
    const g = q.gates;
    ok(`质量清单：title超长${g.titleOver.count} title重复${g.titleDup.count} desc重复${g.descDup.count} desc超宽${g.descOver.count} | 宽度 title ${q.dist.titleWidth.median}/${q.dist.titleWidth.max} desc ${q.dist.descWidth.median}/${q.dist.descWidth.max} | allGreen=${q.allGreen}`);
    if (!q.allGreen) fail('质量清单 allGreen=false（存在红警项）');
  }
} catch (e) {
  fail('title 门禁失败\n' + e.stdout?.toString() + (String(e).includes('title-quality') ? String(e) : ''));
}

/* 6) ld+json 结构化数据门禁：en 词页须含可解析 DefinedTerm 且 description 与词源库一致；中文页不得含 DefinedTerm */
try {
  const ETYM = (await import(path.join(ROOT, 'src/data/etymologies.mjs'))).default;
  const { CATS } = await import(path.join(ROOT, 'src/data/index.mjs'));
  const enWords = CATS.find(c => c.id === 'en').words.filter(w => ETYM[w]);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : d.name === 'index.html' ? [path.join(dir, d.name)] : []);
  const namePages = walk(path.join(ROOT, 'dist/name'));
  let enOk = 0, enMissing = [], enBad = [], cnLeak = [];
  const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const p of namePages) {
    const word = path.basename(path.dirname(p));
    const html = fs.readFileSync(p, 'utf-8');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(m => m[1]);
    let dt = null;
    for (const b of blocks) {
      let d;
      try { d = JSON.parse(b); } catch { enBad.push(word + '（JSON 解析失败）'); continue; }
      if (d['@type'] === 'DefinedTerm') dt = d;
    }
    if (ETYM[word] && enWords.includes(word)) {
      if (!dt) enMissing.push(word);
      else if (dt.name !== word || unesc(dt.description || '') !== unesc(ETYM[word]) || !dt.termCode) enBad.push(word + '（字段不一致）');
      else enOk++;
    } else if (dt) cnLeak.push(word);
  }
  if (enMissing.length || enBad.length || cnLeak.length) {
    fail(`ld+json 门禁：en 缺 DefinedTerm ${enMissing.length} 页 ${enMissing.slice(0, 5)} | 字段不一致 ${enBad.length} ${enBad.slice(0, 5)} | 中文页泄漏 ${cnLeak.length} ${cnLeak.slice(0, 5)}`);
  } else ok(`ld+json 门禁：DefinedTerm ${enOk}/${enWords.length} 全量一致，中文页零泄漏`);
} catch (e) { fail('ld+json 门禁运行失败\n' + e.message); }

/* 7) 日期聚合页门禁：/kw/d/ 页全部存在性（反查索引 vs dist）、页内专题直链均指向真实详情页、每页专题数 ≥3 */
try {
  const { datePageIsos, dateHref, kwDateData } = await import(path.join(ROOT, 'src/data/kwDatePages.mjs'));
  const isos = datePageIsos();
  const missingPage = isos.filter(iso => !fs.existsSync(path.join(ROOT, 'dist', 'kw', 'd', iso, 'index.html')));
  const slugExists = (slug) => fs.existsSync(path.join(ROOT, 'dist', 'kw', slug, 'index.html')) || fs.existsSync(path.join(ROOT, 'dist', 'kw', slug, 'index.html'.replace('index.html', ''), 'index.html'));
  let badLinks = [], thin = [];
  for (const iso of isos) {
    const f = path.join(ROOT, 'dist', 'kw', 'd', iso, 'index.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf-8');
    const d = kwDateData(iso);
    if (d.total < 3) thin.push(iso + '=' + d.total);
    for (const u of [...html.matchAll(/href="(\/kw\/kw-[^"]+\/)"/g)].map(m => m[1])) {
      const slug = u.replace('/kw/', '').replace(/\/$/, '');
      if (!slugExists(slug)) badLinks.push(iso + '→' + slug);
    }
  }
  /* 全站任何页面不得链到不存在的 /kw/d/ 页 */
  const walkAll = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(x =>
    x.isDirectory() ? walkAll(path.join(dir, x.name)) : x.name === 'index.html' ? [path.join(dir, x.name)] : []);
  const ghost = [];
  for (const f of walkAll(path.join(ROOT, 'dist', 'kw'))) {
    const html = fs.readFileSync(f, 'utf-8');
    for (const u of [...html.matchAll(/href="(\/kw\/d\/[^"]+\/)"/g)].map(m => m[1])) {
      if (!fs.existsSync(path.join(ROOT, 'dist', u.replace(/\/$/, ''), 'index.html'))) ghost.push(u);
    }
  }
  if (missingPage.length || badLinks.length || thin.length || ghost.length) {
    fail(`日期页门禁：缺页 ${missingPage.length} ${missingPage.slice(0, 5)} | 死链 ${badLinks.length} ${badLinks.slice(0, 5)} | 薄页(<3) ${thin.length} ${thin.slice(0, 5)} | 幽灵链接 ${ghost.length} ${[...new Set(ghost)].slice(0, 5)}`);
  } else ok(`日期页门禁：${isos.length} 页全存在，专题直链 0 死链，薄页 0，幽灵链接 0`);
} catch (e) { fail('日期页门禁运行失败\n' + e.message); }

/* 8) 英文分站 /en/ 门禁：页面存在性、title 唯一性、title≤30/desc≤75 全角宽、/en/ 幽灵链接 0、JSON-LD 可解析 */
try {
  const { EN_PAGES, enDateIsos, enDateHref } = await import(path.join(ROOT, 'src/data/en/enPages.mjs'));
  const { EN_PLATFORMS, EN_BABY_THEMES } = await import(path.join(ROOT, 'src/data/en/enPlatforms.mjs'));
  const { enTitle, enDesc, EN_TITLE_MAX, EN_DESC_MAX } = await import(path.join(ROOT, 'src/data/en/enSeo.mjs'));
  const { textWidth } = await import(path.join(ROOT, 'src/data/safeCut.mjs'));
  const enRoot = path.join(ROOT, 'dist', 'en');
  const missing = EN_PAGES.filter(p => !fs.existsSync(path.join(enRoot, p.category, p.key, p.iso, 'index.html')));
  const missingDaily = enDateIsos().filter(iso => !fs.existsSync(path.join(enRoot, 'daily', iso, 'index.html')));
  if (!fs.existsSync(path.join(enRoot, 'index.html'))) missing.push({ href: '/en/' });
  /* hub 页：/en/{cat}/ 2 页 + /en/{cat}/{key}/ 7 页 */
  const hubMissing = [];
  for (const cat of ['social', 'baby']) {
    if (!fs.existsSync(path.join(enRoot, cat, 'index.html'))) hubMissing.push('/en/' + cat + '/');
    const keys = cat === 'social' ? Object.keys(EN_PLATFORMS) : Object.keys(EN_BABY_THEMES);
    for (const k of keys) if (!fs.existsSync(path.join(enRoot, cat, k, 'index.html'))) hubMissing.push(`/en/${cat}/${k}/`);
  }
  /* hub hasPart 全量断言：ItemList 条数 = 该平台/主题的日期页数（不全量即红） */
  const hubLD = [];
  for (const cat of ['social', 'baby']) {
    const keys = cat === 'social' ? Object.keys(EN_PLATFORMS) : Object.keys(EN_BABY_THEMES);
    for (const k of keys) {
      const f = path.join(enRoot, cat, k, 'index.html');
      if (!fs.existsSync(f)) continue;
      const html = fs.readFileSync(f, 'utf-8');
      const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
      let found = null;
      for (const raw of lds) { try { const o = JSON.parse(raw); if (o['@type'] === 'CollectionPage' && o.hasPart?.itemListElement) { found = o.hasPart.itemListElement.length; break; } } catch {} }
      const expect = EN_PAGES.filter(p => p.category === cat && p.key === k).length;
      if (found === null) hubLD.push(`/en/${cat}/${k}/ 无 CollectionPage hasPart`);
      else if (found !== expect) hubLD.push(`/en/${cat}/${k}/ hasPart ${found}≠${expect}`);
    }
  }
  const bcBad = [];
  for (const p of EN_PAGES) {
    const f = path.join(enRoot, p.category, p.key, p.iso, 'index.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf-8');
    for (const want of [`href="/en/${p.category}/"`, `href="/en/${p.category}/${p.key}/"`, `href="/en/daily/${p.iso}/"`]) {
      if (!html.includes(want)) { bcBad.push(p.href + ' 缺 ' + want); break; }
    }
  }
  const seenT = new Map(), dupT = [], wideT = [], wideD = [], ldBad = [];
  for (const p of EN_PAGES) {
    const t = enTitle(p), d = enDesc(p);
    if (textWidth(t) > EN_TITLE_MAX) wideT.push(p.href + ' ' + textWidth(t));
    if (textWidth(d) > EN_DESC_MAX) wideD.push(p.href + ' ' + textWidth(d));
    if (seenT.has(t)) dupT.push(t); seenT.set(t, p.href);
    const f = path.join(enRoot, p.category, p.key, p.iso, 'index.html');
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf-8');
    if (!html.includes('<title>' + t.replace(/&/g, '&amp;') + '</title>')) ldBad.push('title不同源 ' + p.href);
    const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
    const types = [];
    for (const raw of lds) { try { types.push(JSON.parse(raw)['@type']); } catch { ldBad.push('LD解析失败 ' + p.href); } }
    if (!types.includes('Article') || !types.includes('ItemList')) ldBad.push('缺 Article/ItemList ' + p.href);
    for (const n of p.names) if (!html.includes('>' + n + '<')) { ldBad.push('名字缺失 ' + p.href + ' ' + n); break; }
  }
  /* 全站（含中文页）不得链到不存在的 /en/ 页 */
  const enGhost = [];
  const walkEn = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(x =>
    x.isDirectory() ? walkEn(path.join(dir, x.name)) : x.name === 'index.html' ? [path.join(dir, x.name)] : []);
  for (const f of walkEn(path.join(ROOT, 'dist'))) {
    const html = fs.readFileSync(f, 'utf-8');
    for (const u of [...html.matchAll(/href="(\/en\/[^"#?]*)"/g)].map(m => m[1])) {
      if (u.endsWith('.xml') || u.endsWith('.png') || u.endsWith('.css')) continue;
      const rel = u.replace(/^\//, '').replace(/\/$/, '');
      if (!fs.existsSync(path.join(ROOT, 'dist', rel, 'index.html')) && !fs.existsSync(path.join(ROOT, 'dist', rel))) enGhost.push(u);
    }
  }
  if (missing.length || missingDaily.length || hubMissing.length || hubLD.length || bcBad.length || dupT.length || wideT.length || wideD.length || ldBad.length || enGhost.length) {
    fail(`英文分站门禁：缺页 ${missing.length} ${missing.slice(0, 3).map(x => x.href ?? x)} | 日页缺 ${missingDaily.length} | hub缺 ${hubMissing.length} ${hubMissing.slice(0, 3)} | hub hasPart不全量 ${hubLD.length} ${hubLD.slice(0, 3)} | breadcrumb断链 ${bcBad.length} ${bcBad.slice(0, 2)} | title重复 ${dupT.length} ${dupT.slice(0, 2)} | title超宽 ${wideT.length} ${wideT.slice(0, 2)} | desc超宽 ${wideD.length} ${wideD.slice(0, 2)} | ld/同源问题 ${ldBad.length} ${ldBad.slice(0, 3)} | 幽灵链接 ${enGhost.length} ${[...new Set(enGhost)].slice(0, 3)}`);
  } else ok(`英文分站门禁：${EN_PAGES.length} 专题 + ${enDateIsos().length} 日聚合 + 9 hub + 首页全存在，breadcrumb 三段全链化，title 唯一且 ≤${EN_TITLE_MAX * 2} 字符，desc ≤${EN_DESC_MAX * 2} 字符，JSON-LD 可解析，幽灵链接 0`);
} catch (e) { fail('英文分站门禁运行失败\n' + e.message); }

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
  /* datePages：日期聚合页扩容观察（页数/平均专题数/最近 3 个 iso/今日新增 iso），供日报连日追踪增长率 */
  let datePages = null;
  try {
    const dp = await import(path.join(ROOT, 'src/data/kwDatePages.mjs'));
    const isos = dp.datePageIsos();
    const totals = isos.map(iso => dp.kwDateData(iso).total);
    datePages = {
      pages: isos.length,
      avgTopics: isos.length ? +(totals.reduce((a, b) => a + b, 0) / isos.length).toFixed(1) : 0,
      latest: isos.slice(-3),
      todayAdded: isos.filter(iso => iso === new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10)).length,
    };
  } catch { /* 无日期页模块时日报不带该字段 */ }
  console.log('\n__JSON__' + JSON.stringify({ total, groups, datePages, ok: process.exitCode !== 1, at: new Date().toISOString() }));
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
