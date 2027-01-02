#!/usr/bin/env node
/* title-quality.json 结构校验单测：合法样例 + 四路负向（坏 JSON/缺字段/矛盾 ok/allGreen 矛盾） */
import { validateQuality, pushHistory, HISTORY_MAX, qualityTrend } from './quality-schema.mjs';

let bad = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); bad++; } else console.log('✓ ' + msg); };
const base = {
  generatedAt: '2027-01-02T10:00:00.000Z', pages: 5850, allGreen: true,
  gates: {
    titleOver: { count: 0, max: 30, ok: true }, titleDup: { count: 0, groups: 0, ok: true },
    descDup: { count: 0, groups: 0, ok: true }, descOver: { count: 0, max: 75, ok: true },
  },
  dist: { titleWidth: { max: 30, median: 22.5 }, descWidth: { max: 74, median: 53 } },
  history: [{ at: '2027-01-02T10:00:00.000Z', allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }],
};

ok(validateQuality(base) === null, '合法样例通过');
ok(validateQuality('bad json string') !== null, '负向1：非对象拒绝');
ok(validateQuality({ ...base, dist: undefined }) !== null, '负向2：缺字段拒绝');
ok(validateQuality({ ...base, gates: { ...base.gates, titleOver: { count: 2, max: 30, ok: true } } }) !== null, '负向3：ok 与 count 矛盾拒绝');
ok(validateQuality({ ...base, allGreen: false }) !== null, '负向4：allGreen 与 gates 矛盾拒绝');
ok(validateQuality({ ...base, generatedAt: 'yesterday' }) !== null, '负向5：时间戳非法拒绝');

/* history 轨迹：合法 + 截断 + 负向 */
const histBase = (h, generatedAt = base.generatedAt) => ({ ...base, generatedAt, history: h });
ok(validateQuality(histBase([{ at: base.generatedAt, allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }])) === null, 'history 合法样例通过');
const many = Array.from({ length: HISTORY_MAX + 10 }, (_, i) => ({ at: `2027-01-0${1 + (i % 8)}T00:00:00.000Z`, allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }));
const trimmed = pushHistory(many, { at: '2027-01-02T00:00:00.000Z', allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } });
ok(trimmed.length === HISTORY_MAX, `截断逻辑：41 条追加后保留 ${HISTORY_MAX} 条`);
ok(trimmed[trimmed.length - 1].at === '2027-01-02T00:00:00.000Z', '截断逻辑：最新条目在末尾（旧的被挤出）');
ok(validateQuality(histBase(trimmed, trimmed[trimmed.length - 1].at)) === null, '截断后的 history 通过校验');
ok(validateQuality(histBase(Array.from({ length: HISTORY_MAX + 1 }, (_, i) => ({ at: base.generatedAt, allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } })))) !== null, `负向6：history 超 ${HISTORY_MAX} 条拒绝`);
ok(validateQuality(histBase([{ at: base.generatedAt, allGreen: 'yes', counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }])) !== null, '负向7：history 条目 allGreen 非布尔拒绝');
ok(validateQuality(histBase([])) !== null, '负向8：history 空数组拒绝（末条须与 generatedAt 一致，空即无当前快照）');
/* 旧格式文件（无 history 字段）合成兼容 */
ok(validateQuality({ ...base, history: [{ at: base.generatedAt, allGreen: true, counts: { titleOver: 0, titleDup: 0, descDup: 0, descOver: 0 } }] }) === null, '旧格式合成条目兼容');

/* qualityTrend 质量趋势计算（日报消费）：含红警 fixture */
const redHist = [
  { at: '2027-01-01T02:00:00.000Z', allGreen: false, counts: { titleOver: 3, titleDup: 12, descDup: 0, descOver: 8 } },
  { at: '2027-01-01T10:00:00.000Z', allGreen: true, counts: { titleOver: 0, titleDup: 5, descDup: 0, descOver: 0 } },
  { at: '2027-01-02T10:00:00.000Z', allGreen: false, counts: { titleOver: 0, titleDup: 0, descDup: 2, descOver: 0 } },
];
const t1 = qualityTrend(redHist);
ok(t1.total === 3 && t1.redCount === 2, '趋势：总数 3 / 红警 2 次');
ok(t1.lastRedAt === '2027-01-02T10:00:00.000Z', '趋势：最近红警时间取末次 → ' + t1.lastRedAt);
ok(t1.maxCounts.titleDup === 12 && t1.maxCounts.titleOver === 3 && t1.maxCounts.descDup === 2 && t1.maxCounts.descOver === 8, '趋势：四项 counts 历史最大值');
const t2 = qualityTrend(redHist.filter(e => e.allGreen));
ok(t2.redCount === 0 && t2.lastRedAt === null, '趋势：全绿轨迹 redCount=0 / lastRedAt=null');
ok(qualityTrend([]).total === 0 && qualityTrend(undefined).total === 0, '趋势：空/缺 history 兜底为 0');
const t3 = qualityTrend([{ at: 'x', allGreen: true }]); /* 缺 counts 不崩 */
ok(t3.maxCounts.titleOver === 0, '趋势：条目缺 counts 容错');

if (bad) { console.error(`✗ ${bad} 例失败`); process.exit(1); }
console.log('✅ title-quality 结构+趋势单测 19 例全过（含截断逻辑+8 路负向+趋势 6 例）');
