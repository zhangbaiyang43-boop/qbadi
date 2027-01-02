#!/usr/bin/env node
/* title-quality.json 结构校验单测：合法样例 + 四路负向（坏 JSON/缺字段/矛盾 ok/allGreen 矛盾） */
import { validateQuality } from './quality-schema.mjs';

let bad = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); bad++; } else console.log('✓ ' + msg); };
const base = {
  generatedAt: '2027-01-02T10:00:00.000Z', pages: 5850, allGreen: true,
  gates: {
    titleOver: { count: 0, max: 30, ok: true }, titleDup: { count: 0, groups: 0, ok: true },
    descDup: { count: 0, groups: 0, ok: true }, descOver: { count: 0, max: 75, ok: true },
  },
  dist: { titleWidth: { max: 30, median: 22.5 }, descWidth: { max: 74, median: 53 } },
};

ok(validateQuality(base) === null, '合法样例通过');
ok(validateQuality('bad json string') !== null, '负向1：非对象拒绝');
ok(validateQuality({ ...base, dist: undefined }) !== null, '负向2：缺字段拒绝');
ok(validateQuality({ ...base, gates: { ...base.gates, titleOver: { count: 2, max: 30, ok: true } } }) !== null, '负向3：ok 与 count 矛盾拒绝');
ok(validateQuality({ ...base, allGreen: false }) !== null, '负向4：allGreen 与 gates 矛盾拒绝');
ok(validateQuality({ ...base, generatedAt: 'yesterday' }) !== null, '负向5：时间戳非法拒绝');

if (bad) { console.error(`✗ ${bad} 例失败`); process.exit(1); }
console.log('✅ title-quality 结构校验单测 6 例全过');
