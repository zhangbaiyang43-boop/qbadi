#!/usr/bin/env node
/*
 * gen-kw-daily.mjs — 每日长尾矩阵扩量：5 类 × 30 = 150 篇
 *   1 平台形容词 2 手游 3 网游 4 社交平台 5 英语
 * 规则：
 *   - 组合从 (日期变体 × 平台 × 形容词 × 类型) 笛卡尔积按确定性顺序取下一批，
 *     游标存 reports/kw-auto-state.json，跨天不重复
 *   - 名字全部来自 index.mjs 真实词库，≤7 字（kwBuild 内过滤）
 *   - 日期标签用未来 N 天的轮换（倒计时徽章自动生效）
 * 用法：node scripts/gen-kw-daily.mjs [--count 150]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QIYE_CITY_PLATFORMS } from '../src/data/platformPoolsQiye.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const autoPath = path.join(root, 'src', 'data', 'kwAuto.json');
const statePath = path.join(root, 'reports', 'kw-auto-state.json');

const BUCKETS = [
  { key: 'plat-adj', platforms: ['douyin', 'weixin', 'xhs'], adjs: ['best', 'handsome', 'cute'], types: ['网名', '昵称'] },
  { key: 'mobile-game', platforms: ['wangzhe', 'yuanshen', 'hepingshiying', 'sanjiao', 'danzai', 'xingqiong', 'diwu'], adjs: ['best', 'handsome', 'cute'], types: ['名字', '网名'] },
  { key: 'net-game', platforms: ['lol', 'mhxy'], adjs: ['best', 'handsome', 'cute'], types: ['网名', '名字'] },
  { key: 'social', platforms: ['weibo', 'qq', 'kuaishou', 'bilibili'], adjs: ['best', 'handsome', 'cute'], types: ['网名', '昵称'] },
  { key: 'english', platforms: ['english'], adjs: ['best', 'handsome', 'cute'], types: ['网名', '英文名'] },
  { key: 'qiye-co', platforms: ['gongsi', 'qiye-east', 'qiye-south', 'qiye-north', 'qiye-west', 'qiye-zhejiang', 'qiye-guangdong', 'qiye-hebei', 'qiye-sichuan', 'qiye-jiangsu', 'qiye-fujian', 'qiye-henan', 'qiye-hubei', 'qiye-hunan', 'qiye-shaanxi', 'qiye-anhui', 'qiye-liaoning', ...Object.keys(QIYE_CITY_PLATFORMS)], adjs: ['dasha', 'best', 'handsome'], types: ['公司名字', '公司名称'] },
  { key: 'qiye-ge', platforms: ['getihu'], adjs: ['cute', 'best', 'dasha'], types: ['个体户名字', '店名'] },
  { key: 'xiaohai', platforms: ['nanbao', 'nvbao', 'ruming'], adjs: ['best', 'cute'], types: ['名字', '小名'] },
  { key: 'xiaoshuo', platforms: ['xuanhuan', 'dushi', 'gufeng'], adjs: ['best', 'handsome'], types: ['小说名', '书名'] },
];

const argCount = process.argv.includes('--count') ? parseInt(process.argv[process.argv.indexOf('--count') + 1]) : 150;
const per = Math.floor(argCount / BUCKETS.length);
const perTail = argCount - per * BUCKETS.length;

const state = fs.existsSync(statePath)
  ? JSON.parse(fs.readFileSync(statePath, 'utf8'))
  : { cursor: {} };
const auto = fs.existsSync(autoPath)
  ? JSON.parse(fs.readFileSync(autoPath, 'utf8'))
  : [];
const existSlugs = new Set(auto.map(x => x.slug));

// 读取静态 KW_PAGES 的 slug，避免重复（简易正则抽取，不 import .astro）
const kwMjs = fs.readFileSync(path.join(root, 'src', 'data', 'kw.mjs'), 'utf8');
for (const m of kwMjs.matchAll(/slug:\s*'([^']+)'/g)) existSlugs.add(m[1]);

const now = new Date(Date.now() + 8 * 3600 * 1000);
const fmt = d => `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const ADJ_PINYIN0 = { best: 'zuihaoting', handsome: 'zuishuai', cute: 'zuimeng', dasha: 'zuidaqi' };
const TYPE_PINYIN0 = { '网名': 'wangming', '昵称': 'nicheng', '名字': 'mingzi', '英文名': 'yingwen', '公司名字': 'gongsi', '公司名称': 'gongsicheng', '个体户名字': 'getihu', '店名': 'dianming', '小名': 'xiaoming', '小说名': 'xiaoshuoming', '书名': 'shuming' };
/* Phase 0: 今日缺口优先补齐——每个平台当天至少 1 篇（off=0「就是今天」），cron 每日先跑本段再排未来页 */
const PINYIN = { douyin: 'douyin', weixin: 'weixin', xhs: 'xiaohongshu', wangzhe: 'wangzhe', yuanshen: 'yuanshen', lol: 'lol', mhxy: 'menghuan', weibo: 'weibo', qq: 'qq', english: 'yingwen', hepingshiying: 'heping', kuaishou: 'kuaishou', bilibili: 'bilibili', sanjiao: 'sanjiao', danzai: 'danzai', xingqiong: 'xingqiong', diwu: 'diwu', gongsi: 'gongsi', getihu: 'getihu', nanbao: 'nanbao', nvbao: 'nvbao', ruming: 'ruming', xuanhuan: 'xuanhuan', dushi: 'dushi', gufeng: 'gufeng', 'qiye-east': 'huadong', 'qiye-south': 'huanan', 'qiye-north': 'huabei', 'qiye-west': 'xinan', 'qiye-zhejiang': 'zhejiang', 'qiye-guangdong': 'guangdong', 'qiye-hebei': 'hebei', 'qiye-sichuan': 'sichuan', 'qiye-jiangsu': 'jiangsu', 'qiye-fujian': 'fujian', 'qiye-henan': 'henan', 'qiye-hubei': 'hubei', 'qiye-hunan': 'hunan', 'qiye-shaanxi': 'shaanxi', 'qiye-anhui': 'anhui', 'qiye-liaoning': 'liaoning', ...Object.fromEntries(Object.keys(QIYE_CITY_PLATFORMS).map(k => [k, k.replace('city-', '')])) };
const TODAY_ISO = iso(now);
const TODAY_COMPACT = TODAY_ISO.replaceAll('-', '');
const todayPlats = new Set();
for (const a of auto) { const m = new RegExp(`^kw-([a-z-]+?)-${TODAY_COMPACT}-`).exec(a.slug); if (m) todayPlats.add(m[1]); }
for (const m of kwMjs.matchAll(/slug:\s*'([^']+)'/g)) { const mm = new RegExp(`^kw-([a-z-]+?)-${TODAY_COMPACT}-`).exec(m[1]); if (mm) todayPlats.add(mm[1]); }
let gapAdded = 0;
for (const b of BUCKETS) {
  for (const plat of b.platforms) {
    const pin = PINYIN[plat];
    if (!pin || todayPlats.has(pin)) continue;
    const adj = b.adjs[0], type = b.types[0];
    let slug = `kw-${pin}-${TODAY_COMPACT}-${ADJ_PINYIN0[adj]}-${TYPE_PINYIN0[type]}`;
    let sn = 2;
    while (existSlugs.has(slug)) slug = `kw-${pin}-${TODAY_COMPACT}-${ADJ_PINYIN0[adj]}-${TYPE_PINYIN0[type]}-${sn++}`;
    existSlugs.add(slug);
    auto.push({ slug, iso: TODAY_ISO, date: fmt(now), festival: '', platform: plat, adj, type });
    gapAdded++;
  }
}
const gapMsg = gapAdded ? `✓ 今日缺口补齐 ${gapAdded} 篇（${TODAY_ISO}）` : `✓ 今日各平台均已更新，无需补漏`;
console.log(gapMsg);
/* 红警：补漏数 > 20 = 当日缺口异常（cron 正常跑应当只有个位数），写入日报状态供 daily.mjs 汇聚 */
const gapAlert = gapAdded > 20;
fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports', 'kw-daily-status.json'), JSON.stringify({
  date: TODAY_ISO, gapAdded, alert: gapAlert, at: new Date().toISOString(), msg: gapMsg,
}, null, 2));
if (gapAlert) console.log(`🚨 当日缺口异常：补漏 ${gapAdded} 篇 > 20，已写入 reports/kw-daily-status.json（日报将标记）`);


let added = gapAdded;
/* 同日同平台同 adj+type 组合去重（历史 -2 重复 slug 的根因；title 消重后必须防再生成） */
const comboSeen = new Set(auto.filter(x => x.iso).map(x => `${x.iso}|${x.platform}|${x.adj}|${x.type}`));
for (let bi = 0; bi < BUCKETS.length; bi++) {
  const b = BUCKETS[bi];
  const cur = state.cursor[b.key] || 0;
  const target = per + (bi < perTail ? 1 : 0);
  let made = 0, i = cur;
  while (made < target && i < cur + 5000) {
    // 组合枚举：i → (日期偏移, 平台, 形容词, 类型)
    const np = b.platforms.length, na = b.adjs.length, nt = b.types.length;
    const dateIdx = Math.floor(i / (np * na * nt));
    const pi = Math.floor(i / (na * nt)) % np;
    const ai = Math.floor(i / nt) % na;
    const ti = i % nt;
    const off = dateIdx % 60 + 1; // 未来 1-60 天轮换，保证倒计时有效且页面随构建变新鲜
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
    const plat = b.platforms[pi], adj = b.adjs[ai], type = b.types[ti];
    const date = fmt(d);
    const PLAT_PINYIN = { douyin: 'douyin', weixin: 'weixin', xhs: 'xiaohongshu', wangzhe: 'wangzhe', yuanshen: 'yuanshen', lol: 'lol', mhxy: 'menghuan', weibo: 'weibo', qq: 'qq', english: 'yingwen', hepingshiying: 'heping', kuaishou: 'kuaishou', bilibili: 'bilibili', sanjiao: 'sanjiao', danzai: 'danzai', xingqiong: 'xingqiong', diwu: 'diwu', gongsi: 'gongsi', getihu: 'getihu', nanbao: 'nanbao', nvbao: 'nvbao', ruming: 'ruming', xuanhuan: 'xuanhuan', dushi: 'dushi', gufeng: 'gufeng', 'qiye-east': 'huadong', 'qiye-south': 'huanan', 'qiye-north': 'huabei', 'qiye-west': 'xinan', 'qiye-zhejiang': 'zhejiang', 'qiye-guangdong': 'guangdong', 'qiye-hebei': 'hebei', 'qiye-sichuan': 'sichuan', 'qiye-jiangsu': 'jiangsu', 'qiye-fujian': 'fujian', 'qiye-henan': 'henan', 'qiye-hubei': 'hubei', 'qiye-hunan': 'hunan', 'qiye-shaanxi': 'shaanxi', 'qiye-anhui': 'anhui', 'qiye-liaoning': 'liaoning', ...Object.fromEntries(Object.keys(QIYE_CITY_PLATFORMS).map(k => [k, k.replace('city-', '')])) };
    const ADJ_PINYIN = { best: 'zuihaoting', handsome: 'zuishuai', cute: 'zuimeng', dasha: 'zuidaqi' };
    const TYPE_PINYIN = { '网名': 'wangming', '昵称': 'nicheng', '名字': 'mingzi', '英文名': 'yingwen', '公司名字': 'gongsi', '公司名称': 'gongsicheng', '个体户名字': 'getihu', '店名': 'dianming', '小名': 'xiaoming', '小说名': 'xiaoshuoming', '书名': 'shuming' };
    let slug = `kw-${PLAT_PINYIN[plat]}-${iso(d).replaceAll('-', '')}-${ADJ_PINYIN[adj]}-${TYPE_PINYIN[type]}`;
    let sn = 2;
    while (existSlugs.has(slug)) slug = `kw-${PLAT_PINYIN[plat]}-${iso(d).replaceAll('-', '')}-${ADJ_PINYIN[adj]}-${TYPE_PINYIN[type]}-${sn++}`;
    i++;
    if (existSlugs.has(slug)) continue;
    const comboKey = `${iso(d)}|${plat}|${adj}|${type}`;
    if (comboSeen.has(comboKey)) continue;
    comboSeen.add(comboKey);
    auto.push({ slug, iso: iso(d), date, festival: '', platform: plat, adj, type });
    existSlugs.add(slug);
    made++;
    added++;
  }
  state.cursor[b.key] = i;
}

fs.mkdirSync(path.dirname(autoPath), { recursive: true });
fs.writeFileSync(autoPath, JSON.stringify(auto, null, 1));
fs.mkdirSync(path.dirname(statePath), { recursive: true });
fs.writeFileSync(statePath, JSON.stringify(state));
console.log(`✓ 本次新增 ${added} 篇（累计 ${auto.length} 篇 auto 页）`);
