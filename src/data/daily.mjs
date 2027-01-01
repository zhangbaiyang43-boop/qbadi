/* =========================================================
   每日精选逻辑：页面（[date].astro）与 CI 脚本（daily.mjs）共用
   同一日期 → 同一批名字，跨构建稳定
========================================================= */
import { CATS } from './index.mjs';
import CHAR_MEANINGS from './charMeanings.mjs';

/* 与前端 demo 一致的种子洗牌 */
export function seededShuffle(arr, seedStr){
  let s=0;
  for(let i=0;i<seedStr.length;i++) s=(s*31+seedStr.charCodeAt(i))>>>0;
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){
    s=(s*1103515245+12345)&0x7fffffff;
    const j=s%(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

/* 名字的一句话解析摘要：取首字意象 */
export function nameSummary(name, cat){
  const first=[...name][0];
  const m=CHAR_MEANINGS[first];
  if(m) return `「${first}」${m}`;
  return cat ? `${cat.name}风格，气质干净` : '气质干净，耐看';
}

/* 按日期抽 24 个：每分类 3 个再混洗 */
export function dailyPick(dateStr){
  const out=[];
  for(const c of CATS){
    out.push(...seededShuffle(c.words, dateStr+c.id).slice(0,3).map(w=>({name:w, cat:c})));
  }
  return seededShuffle(out, dateStr).slice(0,24).map(({name,cat})=>({
    name,
    catId:cat.id, catName:cat.name, catIcon:cat.icon,
    summary:nameSummary(name,cat),
  }));
}

/* 日期工具：YYYY-MM-DD */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export function fmt(d){ return d.toISOString().slice(0,10); }
/* 北京时间（UTC+8）：CI 在 UTC 16:00（北京 0 点）运行，UTC 日期会差一天 */
export function beijingNow(){
  return new Date(Date.now() + 8 * 3600 * 1000);
}
/** 北京时间当天 ISO 日期（YYYY-MM-DD）——全站统一口径 */
export function todayBJ(){
  return fmt(beijingNow());
}
export function lastNDays(n, base=beijingNow()){
  const days=[];
  for(let i=0;i<n;i++){ const d=new Date(base); d.setUTCDate(d.getUTCDate()-i); days.push(fmt(d)); }
  return days;
}

/* 历史日期登记表：public/history/dates.json 由 scripts/daily.mjs 每日追加。
   构建时 = 最近 90 天 ∪ 历史登记的全部日期 → 已上线的日期页永不 404 */
export function historyDates(){
  try {
    const raw = JSON.parse(readFileSync(join(ROOT, 'public/history/dates.json'), 'utf-8'));
    return Array.isArray(raw.dates) ? raw.dates.filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
  } catch { return []; }
}
export function allDates(){
  return [...new Set([...historyDates(), ...lastNDays(90)])].sort();
}
