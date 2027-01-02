#!/usr/bin/env node
/* 门禁 tmp e2e（audit-titles 模式推广）：check-chars / check-meanings-coverage 在 tmp 隔离词库上
   负向（缺字/词源缺口/首字缺口）真 exit 1，正向 exit 0，零生产触碰；生产 reports mtime 佐证 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

let bad = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); bad++; } else console.log('✓ ' + msg); };
const REPO = path.resolve(import.meta.dirname, '..');
const prodQ = path.join(REPO, 'reports', 'title-quality.json');
const mtimeBefore = fs.statSync(prodQ).mtimeMs;
const run = (script, env) => {
  try { execFileSync('node', [path.join(REPO, script)], { env: { ...process.env, ...env }, stdio: 'pipe' }); return 0; }
  catch (e) { return e.status ?? 1; }
};
const mk = (files) => { const t = fs.mkdtempSync(path.join(os.tmpdir(), 'gates-e2e-')); for (const [f, c] of Object.entries(files)) { fs.mkdirSync(path.join(t, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(t, f), c); } return t; };

/* —— check-chars：QUALITY_ROOT 注入 —— */
const dictAll = "export default { '冰':'寒冽清澈', '岚':'山间雾气' };\n";
const t1 = mk({
  'src/data/index.mjs': "export const CATS=[{id:'cool',words:['冰岚']}];\n",
  'src/data/charMeanings.mjs': "export default { '冰':'寒冽清澈' };\n",
});
ok(run('scripts/check-chars.mjs', { QUALITY_ROOT: t1 }) === 1, 'check-chars 负向：缺「岚」exit 1');
fs.writeFileSync(path.join(t1, 'src/data/charMeanings.mjs'), dictAll);
ok(run('scripts/check-chars.mjs', { QUALITY_ROOT: t1 }) === 0, 'check-chars 正向：补齐后 exit 0');
fs.rmSync(t1, { recursive: true, force: true });

/* —— check-meanings-coverage：QUALITY_DATA_DIR 注入 —— */
const mkCov = (en, etym, cn, dict) => mk({
  'src/data/index.mjs': `export const CATS=[{id:'en',words:[${en}]},{id:'cool',words:[${cn}]}];\n`,
  'src/data/etymologies.mjs': `export default { ${etym} };\n`,
  'src/data/charMeanings.mjs': `export default { ${dict} };\n`,
});
const t2 = mkCov("'Luna'", "'Luna':'源自拉丁语月亮'", "'冰岚','霜羽'", "'冰':'寒冽清澈'");
ok(run('scripts/check-meanings-coverage.mjs', { QUALITY_DATA_DIR: path.join(t2, 'src/data') }) === 1, 'coverage 负向：en 词缺词源 exit 1');
const t3 = mkCov("'Luna','Fox'", "'Luna':'源自拉丁语月亮'", "'冰岚'", "'冰':'寒冽清澈','岚':'山间雾气'");
ok(run('scripts/check-meanings-coverage.mjs', { QUALITY_DATA_DIR: path.join(t3, 'src/data') }) === 1, 'coverage 负向：中文首字字典缺口 exit 1');
const t4 = mkCov("'Luna','Fox'", "'Luna':'源自拉丁语月亮','Fox':'源自古英语狐狸'", "'冰岚'", "'冰':'寒冽清澈','岚':'山间雾气'");
ok(run('scripts/check-meanings-coverage.mjs', { QUALITY_DATA_DIR: path.join(t4, 'src/data') }) === 0, 'coverage 正向：全量覆盖 exit 0');
[t2, t3, t4].forEach(t => fs.rmSync(t, { recursive: true, force: true }));

/* —— 生产隔离佐证 —— */
ok(fs.statSync(prodQ).mtimeMs === mtimeBefore, '隔离佐证：生产 reports/title-quality.json mtime 未变');

if (bad) { console.error(`✗ ${bad} 例失败`); process.exit(1); }
console.log('✅ 门禁 tmp e2e（check-chars/coverage）6 例全过');
