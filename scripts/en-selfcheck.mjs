#!/usr/bin/env node
/* en 数据层自检（扩池前后各跑一遍，exit 1 = 有红项）：
   1 池长  2 池内重复  3 社交池撞词（社交∩社交/∩baby/∩老站en分类 必须 0）
   4 超长/非ASCII/空格  5 enBuild 确定性+页内去重  6 矩阵 slug 唯一
   baby 主题间撞词允许（真实人名天然跨主题），只统计报告。 */
import { EN_WORDS } from '../src/data/en/enWordPools.mjs';
import { EN_BABY_WORDS } from '../src/data/en/enBabyPools.mjs';
import { enPool, enBuild, enDays, EN_PER_PAGE } from '../src/data/en/enBuild.mjs';
import { EN_PLATFORMS, EN_BABY_THEMES, EN_ADJS } from '../src/data/en/enPlatforms.mjs';
import { CATS } from '../src/data/index.mjs';

let bad = 0;
const P = (c, m) => { if (!c) { console.error('✗ ' + m); bad++; } else console.log('✓ ' + m); };
const ALL = { ...EN_WORDS, ...EN_BABY_WORDS };
const SOCIAL = Object.keys(EN_WORDS);

/* 1 池长 */
for (const [k, w] of Object.entries(EN_WORDS)) P(w.length >= 100, `池长 ${k}=${w.length} >=100`);
for (const [k, w] of Object.entries(EN_BABY_WORDS)) P(w.length >= 60, `池长 ${k}=${w.length} >=60`);

/* 2 池内重复 */
for (const [k, w] of Object.entries(ALL)) {
  const dup = w.filter((x, i) => w.indexOf(x) !== i);
  P(dup.length === 0, `池内重复 ${k}: ${dup.length ? dup.join(',') : '0'}`);
}

/* 3 撞词：社交池严格 0；baby 主题间允许只报告 */
const loc = new Map();
for (const [k, w] of Object.entries(ALL)) for (const x of w) {
  const lo = x.toLowerCase();
  if (!loc.has(lo)) loc.set(lo, []);
  if (!loc.get(lo).includes(k)) loc.get(lo).push(k);
}
const socialClash = [...loc.entries()].filter(([, ks]) => ks.some(k => SOCIAL.includes(k)) && ks.length > 1);
P(socialClash.length === 0, '社交池撞词(∩baby/∩社交): ' + (socialClash.length ? socialClash.map(([w, ks]) => w + '(' + ks.join('/') + ')').join(',') : '0'));
const old = new Set(CATS.find(c => c.id === 'en').words.map(w => w.toLowerCase()));
const socialOld = [...loc.keys()].filter(x => old.has(x) && loc.get(x).some(k => SOCIAL.includes(k)));
P(socialOld.length === 0, '社交池 vs 老站 en 分类 200 词: ' + (socialOld.length ? socialOld.join(',') : '0'));
const babyBaby = [...loc.entries()].filter(([w, ks]) => ks.filter(k => !SOCIAL.includes(k)).length > 1 && !SOCIAL.some(s => ks.includes(s)));
console.log('ℹ️ baby 主题间共用词（允许，真实人名天然跨主题）: ' + babyBaby.length);

/* 4 超长/非ASCII/空格 */
let bad4 = [];
for (const [k, w] of Object.entries(ALL)) {
  const max = EN_PLATFORMS[k]?.maxLen || EN_BABY_THEMES[k]?.maxLen || 20;
  for (const x of w) if (x.length > max || /[^a-zA-Z-]/.test(x)) bad4.push(k + ':' + x);
}
P(bad4.length === 0, '超长/非ASCII/空格: ' + (bad4.length ? bad4.join(',') : '0'));

/* 5 enBuild 确定性 + 页内去重 */
const a = enBuild('instagram', 'best', '2027-01-03'), b = enBuild('instagram', 'best', '2027-01-03');
P(JSON.stringify(a) === JSON.stringify(b), 'enBuild 两次全等');
P(a && a.names.length === EN_PER_PAGE, 'names=12');
P(JSON.stringify(a.names) === JSON.stringify([...new Set(a.names)]), '页内 0 重复');
const baby = enBuild('nature', 'cute', '2027-01-03');
P(baby && baby.kind === 'baby' && baby.names.every(x => /^[A-Z]/.test(x)), 'baby 页人名原样大写');
const social = enBuild('discord', 'cool', '2027-01-03');
P(social && social.names.every(x => /^[a-z]/.test(x)), 'social 页小写');

/* 6 矩阵 slug 唯一 */
const m = enDays(3, Object.keys(EN_WORDS), Object.keys(EN_ADJS));
P(m.length === 3 * Object.keys(EN_WORDS).length * Object.keys(EN_ADJS).length, `enDays 矩阵=${m.length}`);
P(new Set(m.map(x => x.slug)).size === m.length, '矩阵 slug 0 重复');

if (bad) { console.error(`✗ ${bad} 项失败`); process.exit(1); }
console.log('✅ en 数据层自检全绿');
