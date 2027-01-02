#!/usr/bin/env node
/* =========================================================
   daily.mjs — 输出每日精选数据 JSON（供 CI / agent 使用）
   用法：node scripts/daily.mjs [YYYY-MM-DD]
   不传日期 = 今天（UTC）。
   输出：daily-data/<日期>.json + 控制台摘要
   退出码：日期非法时为 1
========================================================= */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dailyPick, lastNDays, fmt } from '../src/data/daily.mjs';
import { qualityTrend } from './quality-schema.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/* 北京时间（UTC+8）：站点受众以北京时区为主，CI 在 UTC 16:00（北京 0 点）运行，
   用 UTC 日期会差一天，这里统一偏移 +8h 后取 ISO 日期 */
export function beijingNow(){
  return new Date(Date.now() + 8 * 3600 * 1000);
}
const arg = process.argv[2] ?? fmt(beijingNow());

if (!/^\d{4}-\d{2}-\d{2}$/.test(arg) || Number.isNaN(Date.parse(arg))) {
  console.error(`✗ 非法日期：${arg}（需要 YYYY-MM-DD）`);
  process.exit(1);
}

/* 汇聚 gen-kw-daily Phase 0 补漏状态：alert=true 表示「当日缺口异常」（补漏>20） */
let kwGap = null;
try {
  const st = JSON.parse(readFileSync(join(root, 'reports', 'kw-daily-status.json'), 'utf-8'));
  if (st.date === arg) {
    kwGap = { gapAdded: st.gapAdded, alert: !!st.alert };
    if (st.alert) console.error(`🚨 当日缺口异常：${st.date} 补漏 ${st.gapAdded} 篇 > 20（${st.msg}）`);
  }
} catch { /* 无状态文件时忽略 */ }

/* 汇聚质量趋势（title-quality.json history → total/redCount/lastRedAt/maxCounts），日报正文「质量趋势」行消费 */
let qualityT = null, qWarn = '';
try {
  const q = JSON.parse(readFileSync(join(root, 'reports', 'title-quality.json'), 'utf-8'));
  qualityT = qualityTrend(q.history);
  qWarn = qualityT.redCount > 0
    ? `🚨 质量趋势：近 ${qualityT.total} 次审计红警 ${qualityT.redCount} 次（最近 ${qualityT.lastRedAt}），峰值 ${JSON.stringify(qualityT.maxCounts)}`
    : `✅ 质量趋势：近 ${qualityT.total} 次审计全绿，历史峰值 ${JSON.stringify(qualityT.maxCounts)}`;
  console.log(qWarn);
} catch { /* 无质量清单时日报不携带该字段 */ }

/* 汇聚日期聚合页观察指标（kwDatePages 单点）：页数/平均专题数/最新日期——daily-data JSON 携带，供连日追踪扩容增长率 */
let datePages = null;
try {
  const dp = await import(pathToFileURL(join(root, 'src/data/kwDatePages.mjs')));
  const isos = dp.datePageIsos();
  const totals = isos.map(iso => dp.kwDateData(iso).total);
  datePages = {
    pages: isos.length,
    avgTopics: isos.length ? +(totals.reduce((a, b) => a + b, 0) / isos.length).toFixed(1) : 0,
    latest: isos.slice(-3),
  };
  console.log(`📅 日期聚合页：${datePages.pages} 页 / 平均 ${datePages.avgTopics} 专题 / 最新 ${datePages.latest.join(', ')}`);
} catch { /* 无模块时日报不带该字段 */ }

const items = dailyPick(arg);
const dir = join(root, 'daily-data');
mkdirSync(dir, { recursive: true });
const file = join(dir, `${arg}.json`);

writeFileSync(file, JSON.stringify({
  date: arg,
  count: items.length,
  url: `https://qbadi.com/daily/${arg}/`,
  kwGap,
  qualityTrend: qualityT,
  datePages,
  names: items,
}, null, 2), 'utf-8');

/* 登记到历史表：public/history/dates.json（已提交 git，下次构建继续生成该页，永不 404） */
const histDir = join(root, 'public/history');
mkdirSync(histDir, { recursive: true });
const histFile = join(histDir, 'dates.json');
let hist = { dates: [] };
if (existsSync(histFile)) {
  try { hist = JSON.parse(readFileSync(histFile, 'utf-8')); } catch {}
}
if (!Array.isArray(hist.dates)) hist.dates = [];
if (!hist.dates.includes(arg)) hist.dates.push(arg);
hist.dates.sort();
hist.updatedAt = new Date().toISOString();
writeFileSync(histFile, JSON.stringify(hist, null, 2), 'utf-8');

console.log(`✓ ${arg} 每日精选 ${items.length} 个 → ${file}`);
console.log(`✓ 历史登记表已更新 → public/history/dates.json（共 ${hist.dates.length} 个日期）`);
console.log('  名单:', items.map(x => x.name).join('、'));
console.log(`  最近 3 天: ${lastNDays(3).join(' / ')}`);
