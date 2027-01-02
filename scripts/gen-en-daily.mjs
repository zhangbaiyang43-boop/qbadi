#!/usr/bin/env node
/* gen-en-daily.mjs — /en/ 英文分站每日扩量：每天 7 个专题（社交 3 平台 + baby 4 主题），
   形容词按「日期天数 mod 该平台允许形容词」确定性轮换。
   规则：滚动窗口 = 今天起 DEAD_DAYS 天（含今天）；已存在的 (iso|key) 组合跳过（重复跑幂等）。
   游标态：reports/en-auto-state.json {lastIso, added}
   用法：node scripts/gen-en-daily.mjs [--days 8] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN_PLATFORMS, EN_BABY_THEMES } from '../src/data/en/enPlatforms.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const autoPath = path.join(root, 'src', 'data', 'en', 'enAuto.json');
const statePath = path.join(root, 'reports', 'en-auto-state.json');

const DAYS = process.argv.includes('--days') ? parseInt(process.argv[process.argv.indexOf('--days') + 1]) : 8;

/* 每个 key 允许的形容词（semantic-valid），轮换用 */
const KEY_ADJS = {
  instagram: ['best', 'aesthetic', 'cute', 'cool'],
  tiktok: ['best', 'cool', 'cute'],
  discord: ['best', 'cool'],
  nature: ['best', 'cute'],
  royal: ['best', 'cute'],
  'one-syllable': ['best', 'cute'],
  unisex: ['best', 'cute'],
};
const KEYS = [...Object.keys(EN_PLATFORMS), ...Object.keys(EN_BABY_THEMES)];

const iso = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const todayBJ = () => { const t = new Date(Date.now() + 8 * 3600 * 1000); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())); };

const auto = fs.existsSync(autoPath) ? JSON.parse(fs.readFileSync(autoPath, 'utf8')) : [];
const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : { lastIso: '', added: 0 };
const seen = new Set(auto.map(x => x.slug));
const seenKey = new Set(auto.map(x => x.iso + '|' + x.key));

const base = todayBJ();
let added = 0;
for (let off = 0; off < DAYS; off++) {
  const d = new Date(base.getTime() + off * 86400000);
  const dayIso = iso(d);
  const dayNum = Math.floor(d.getTime() / 86400000);
  for (const key of KEYS) {
    if (seenKey.has(dayIso + '|' + key)) continue;
    const adjs = KEY_ADJS[key];
    const adj = adjs[dayNum % adjs.length];
    const slug = `en-${key}-${dayIso.replaceAll('-', '')}-${adj}-ideas`;
    if (seen.has(slug)) continue;
    auto.push({ slug, key, adj, iso: dayIso });
    seen.add(slug); seenKey.add(dayIso + '|' + key);
    added++;
  }
}
const lastIso = iso(new Date(base.getTime() + (DAYS - 1) * 86400000));
state.lastIso = lastIso;
state.added = (state.added || 0) + added;
state.at = new Date().toISOString();
fs.mkdirSync(path.dirname(autoPath), { recursive: true });
fs.writeFileSync(autoPath, JSON.stringify(auto, null, 1));
fs.mkdirSync(path.dirname(statePath), { recursive: true });
fs.writeFileSync(statePath, JSON.stringify(state));
console.log(`✓ /en/ 新增 ${added} 篇（累计 ${auto.length} 篇，窗口到 ${lastIso}）`);
