#!/usr/bin/env node
/* =========================================================
   gen-word.mjs — 新增名字的标准流程（说明 + 交互助手）
   运行 `node scripts/gen-word.mjs 交互` 可进入逐词检查模式；
   直接阅读本文件头部即可了解流程。
=========================================================

## 新增名字标准流程（5 步）

1. 【查字典】准备要加的词，检查每个汉字是否已在
   `src/data/charMeanings.mjs`（可用 `node scripts/check-chars.mjs`
   对着词库跑，或先临时把词放进词库再跑校验）。
2. 【缺字先补】有缺字 → 先在 charMeanings.mjs 补意象解析
   （8-12 字，含画面感或情绪联想，句式与相邻条目差异化）。
3. 【加词】把新词加进 `src/data/index.mjs` 对应分类的
   words 数组（不与现有词重复、无敏感词、符合分类气质）。
4. 【跑校验】`node scripts/check-chars.mjs` —— 有缺字会
   以退出码 1 报错并列出缺字，此时回到第 2 步。
5. 【构建】`npm run build`（prebuild 会自动再跑一次校验），
   确认页面数增量 = 新词数，抽查新详情页文案正常。

## Agent 自动化约定

- 上述 5 步全部可脚本化；agent 只允许在 1-4 全部通过后触发构建。
- 任何时候校验退出码为 1，禁止继续 build——先补字。
========================================================= */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

if (args[0] !== '交互') {
  console.log('这是流程说明文件。进入交互检查模式请运行：node scripts/gen-word.mjs 交互 <词1> <词2> ...');
  process.exit(0);
}

const words = args.slice(1).filter(Boolean);
if (!words.length) { console.error('请提供要检查的词，例如：node scripts/gen-word.mjs 交互 星河 归鹤'); process.exit(1); }

const dictSrc = readFileSync(join(root, 'src/data/charMeanings.mjs'), 'utf-8');
const dict = new Set([...dictSrc.matchAll(/'([\u4e00-\u9fa5])'\s*:'/g)].map(m => m[1]));

const rl = createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(r => rl.question(q, r));

for (const w of words) {
  if (!/^[\u4e00-\u9fa5]+$/.test(w)) { console.log(`✗ 「${w}」不是纯中文词，跳过`); continue; }
  const missing = [...new Set(w)].filter(c => !dict.has(c));
  if (missing.length) {
    console.log(`\n「${w}」缺 ${missing.length} 个字：${missing.join(' ')}`);
    for (const c of missing) {
      const meaning = await ask(`  为「${c}」写意象解析（8-12 字，直接回车放弃）：`);
      if (meaning.trim()) console.log(`  → 请把 '${c}':'${meaning.trim()}', 加入 src/data/charMeanings.mjs`);
      else console.log(`  → 跳过「${c}」，该校验会失败直到补齐`);
    }
  } else {
    console.log(`✓ 「${w}」用字齐全，可直接加入词库并构建`);
  }
}
rl.close();
