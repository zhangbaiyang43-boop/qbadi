#!/usr/bin/env node
/* =========================================================
   check-chars.mjs — 词库缺字校验
   扫描 src/data/index.mjs 全部中文名字的用字，
   对照 src/data/charMeanings.mjs 字典：
   - 有缺失 → 逐字列出，退出码 1（prebuild 会拦下构建）
   - 全覆盖 → 打印 OK
   用法：node scripts/check-chars.mjs
========================================================= */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/* QUALITY_ROOT：tmp e2e 测试可注入隔离词库（缺字红警负向验证），缺省为仓库根 */
const root = process.env.QUALITY_ROOT
  ? resolve(process.env.QUALITY_ROOT)
  : join(dirname(fileURLToPath(import.meta.url)), '..');

/* 1. 从词库文件提取所有中文名字（只取 words:[...] 段内的纯中文词） */
const dataSrc = readFileSync(join(root, 'src/data/index.mjs'), 'utf-8');
const wordSections = dataSrc.match(/words:\[([^\]]*)\]/g) ?? [];
const words = wordSections
  .flatMap(seg => seg.match(/'([^']+)'/g) ?? [])
  .map(s => s.slice(1, -1))
  .filter(w => /^[\u4e00-\u9fa5]+$/.test(w));

/* 2. 从字典文件提取已收录的汉字 */
const dictSrc = readFileSync(join(root, 'src/data/charMeanings.mjs'), 'utf-8');
const dict = new Set([...dictSrc.matchAll(/'([\u4e00-\u9fa5])'\s*:'/g)].map(m => m[1]));

/* 3. 比对 */
const used = new Set(words.join(''));
const missing = [...used].filter(c => !dict.has(c));

console.log(`词库检查：${words.length} 个中文名字 / ${used.size} 个唯一用字，字典收录 ${dict.size} 字`);

if (missing.length) {
  console.error(`\n✗ 缺失 ${missing.length} 个字的意象解析：${missing.join(' ')}`);
  console.error('  请先在 src/data/charMeanings.mjs 补齐（每条 8-12 字，句式与相邻条目差异化），再构建。');
  console.error('  标准流程见 scripts/gen-word.mjs');
  process.exit(1);
}

console.log('✓ 用字全部有解析，可以构建。');
