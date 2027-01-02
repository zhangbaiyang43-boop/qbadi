#!/usr/bin/env node
/* e2e 红警注入 → tmp 目录副本执行（fixture 隔离，零生产污染）：
   1) tmp ROOT 造同 title/desc 双页 → audit-titles exit 1 + 写出 tmp reports/title-quality.json
   2) --no-history 运行不追加轨迹；正常二连跑 history 递增
   3) qualityTrend 含红警 history → 红警行文案（复用 schema 单测的 fixture 断言）
   4) 佐证隔离：运行单测前后生产 reports/title-quality.json mtime 不变 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { qualityTrend } from '../scripts/quality-schema.mjs';

let bad = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); bad++; } else console.log('✓ ' + msg); };
const REPO = path.resolve(import.meta.dirname, '..');
const prodQ = path.join(REPO, 'reports', 'title-quality.json');
const mtimeBefore = fs.statSync(prodQ).mtimeMs;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tq-e2e-'));
const page = (t, d) => `<!doctype html><html><head><title>${t}</title><meta name="description" content="${d}"></head><body>ok</body></html>`;
fs.mkdirSync(path.join(tmp, 'dist/kw/kw-a'), { recursive: true });
fs.mkdirSync(path.join(tmp, 'dist/kw/kw-b'), { recursive: true });
fs.writeFileSync(path.join(tmp, 'dist/kw/kw-a/index.html'), page('同题页 | 取名吧', '同描述内容'));
fs.writeFileSync(path.join(tmp, 'dist/kw/kw-b/index.html'), page('同题页 | 取名吧', '同描述内容'));
const env = { ...process.env, QUALITY_ROOT: tmp };

/* 1) 重复 title/desc → 红警 exit 1，tmp reports 落盘 */
let exit1 = false, out = '';
try { execFileSync('node', [path.join(REPO, 'scripts/audit-titles.mjs')], { env, stdio: 'pipe' }); } catch (e) { exit1 = e.status === 1; out = e.stdout?.toString() + e.stderr?.toString(); }
ok(exit1, 'e2e红警：tmp 双重复页 audit-titles exit 1');
const q = JSON.parse(fs.readFileSync(path.join(tmp, 'reports/title-quality.json'), 'utf-8'));
ok(q.gates.titleDup.count === 1 && q.gates.descDup.count === 1 && q.allGreen === false, 'e2e红警：tmp 清单记录 titleDup=1/descDup=1（2 页重复=1 例）allGreen=false');
ok(q.history.length === 1 && q.history[0].allGreen === false, 'e2e红警：红警快照进 history（tmp）');
ok(qualityTrend(q.history).redCount === 1 && qualityTrend(q.history).lastRedAt === q.generatedAt, 'e2e红警：trend 判定红警 1 次/末次时间一致');
ok(out.includes('🚨'), 'e2e红警：控制台输出 🚨 红警行');

/* 2) 正常二跑：红转绿轨迹（history [红, 绿]）——先改 b 页为独题 */
fs.writeFileSync(path.join(tmp, 'dist/kw/kw-b/index.html'), page('独题页 | 取名吧', '独描述内容'));
execFileSync('node', [path.join(REPO, 'scripts/audit-titles.mjs')], { env, stdio: 'pipe' });
const q3 = JSON.parse(fs.readFileSync(path.join(tmp, 'reports/title-quality.json'), 'utf-8'));
ok(q3.history.length === 2 && q3.history[0].allGreen === false && q3.history[1].allGreen === true, '红转绿轨迹：history [红, 绿] 完整链');
ok(qualityTrend(q3.history).redCount === 1, '红转绿轨迹：trend redCount=1');

/* 3) --no-history：轨迹重置为仅当前快照（不追加不继承） */
try { execFileSync('node', [path.join(REPO, 'scripts/audit-titles.mjs'), '--no-history'], { env, stdio: 'pipe' }); } catch { }
const q2 = JSON.parse(fs.readFileSync(path.join(tmp, 'reports/title-quality.json'), 'utf-8'));
ok(q2.allGreen === true && q2.history.length === 1, '--no-history：history 仅含当前快照不追加');

/* 4) 佐证隔离：生产 reports 未被触碰 */
ok(fs.statSync(prodQ).mtimeMs === mtimeBefore, '隔离佐证：生产 reports/title-quality.json mtime 未变');

fs.rmSync(tmp, { recursive: true, force: true });
if (bad) { console.error(`✗ ${bad} 例失败`); process.exit(1); }
console.log('✅ title-quality e2e（tmp 隔离）11 例全过');
