#!/usr/bin/env node
/* 广告密度审计：估算每页广告槽高度占可视内容的比例，红线 30%。
   静态页无法真实测量像素，用保守代理估算：
   - 每个广告槽按 280px（横幅最大高度，含留白）
   - 内容高度 = 去掉 script/style 后的正文字符数 ÷ 每行约 18 个汉字 × 每行 26px
   用法：node scripts/ad-audit.mjs [dist目录，默认 dist] */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const args = process.argv.slice(2);
const jsonMode = args.includes('--json');
const dist = args.find(a => !a.startsWith('--')) || 'dist';
const AD_H = 280, CHARS_PER_LINE = 18, LINE_H = 26, REDLINE = 0.30;

function walk(dir){
  let out = [];
  for (const f of readdirSync(dir)){
    const p = join(dir, f);
    const s = statSync(p);
    if (s.isDirectory()) out = out.concat(walk(p));
    else if (f.endsWith('.html')) out.push(p);
  }
  return out;
}

const results = [];
for (const file of walk(dist)){
  const html = readFileSync(file, 'utf-8');
  const ads = (html.match(/<ins class="adsbygoogle"/g) || []).length;
  if (!ads) continue;
  const body = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<head[\s\S]*?<\/head>/g, '');
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, '').length;
  const contentH = (text / CHARS_PER_LINE) * LINE_H;
  const adH = ads * AD_H;
  const ratio = adH / (adH + contentH);
  results.push({ page: relative(dist, file), ads, text, ratio: +(ratio * 100).toFixed(1) });
}

results.sort((a, b) => b.ratio - a.ratio);
const bad = results.filter(r => r.ratio > REDLINE * 100);

if (jsonMode) {
  /* 机器可读输出：供 CI / 报告消费 */
  console.log(JSON.stringify({
    generated_at: new Date().toISOString(),
    redline_pct: REDLINE * 100,
    pages_with_ads: results.length,
    over_redline: bad.length,
    pass: bad.length === 0,
    top10: results.slice(0, 10),
  }, null, 2));
} else {
  console.log(`共 ${results.length} 个含广告页面`);
  console.log(`占比最高 10 页:`);
  for (const r of results.slice(0, 10)) console.log(`  ${r.ratio}%  广告×${r.ads}  正文${r.text}字  ${r.page}`);
  console.log(bad.length ? `❌ 超红线(>${REDLINE * 100}%): ${bad.length} 页\n${bad.map(r => `  ${r.ratio}% ${r.page}`).join('\n')}` : `✅ 无页面超过 ${REDLINE * 100}% 红线`);
}
process.exit(bad.length ? 1 : 0);
