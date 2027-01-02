#!/usr/bin/env node
/* safeCut 单测：中文长句截断在标点处 / 无标点硬截 / 宽度保证 / ASCII 半宽 */
import { safeCut, textWidth, PUN } from '../src/data/safeCut.mjs';

let bad = 0;
const ok = (cond, msg) => { if (!cond) { console.error('✗ ' + msg); bad++; } else console.log('✓ ' + msg); };

const long = '高冷简约网名以短、冷、克制为特征，适合不想暴露太多情绪的用户。两个字的高冷网名搜索最多， 其次是三字。';
const r1 = safeCut(long, 20);
ok(r1.endsWith('。') || r1.endsWith('，'), '句读截断：结果落在标点处 → ' + JSON.stringify(r1.slice(-2)));
ok(textWidth(r1) <= 20, '句读截断：宽度 ≤ max（' + textWidth(r1) + '）');

const r2 = safeCut(' 第一句很短。第二句超长了还没结束'.trim(), 10);
ok(r2 === '第一句很短。', '多句截取：取到第一个句号边界 → ' + JSON.stringify(r2));

const r3 = safeCut('这是一段完全没有标点的超长中文内容需要硬截处理才行', 10);
ok(textWidth(r3) <= 10 && !r3.includes('。'), '无标点回退硬截：宽度 ≤ max');

const r4 = safeCut('abc def，中文开头', 6);
ok(textWidth(r4) <= 6, 'ASCII 半宽计入宽度（' + textWidth(r4) + '）');

const r5 = safeCut('短句。', 20);
ok(r5 === '短句。', '不超宽时原样返回');

const r6 = safeCut('首字。后面超长内容还没有任何标点就一直延伸下去远远超过预算宽度了', 3);
ok(r6 === '首字。', '标点在预算开头处也可截取');

const r7 = safeCut('abc', 10);
ok(r7 === 'abc', '纯 ASCII 短串原样返回');

const r8 = safeCut('A。超出部分很长很长很长很长很长很长很长', 4);
ok(r8 === 'A。', 'ASCII+标点混排：截在标点后');

/* 负向：monkey-patch PUN 为空集 → 验证回退硬截路径（finally 恢复） */
{
  const backup = [...PUN];
  try {
    PUN.clear();
    const rn = safeCut('第一句很短。第二句超长内容继续延伸', 10);
    ok(rn === '第一句很短。第二句超', 'PUN 空集回退硬截：按宽度直接截 → ' + JSON.stringify(rn));
    ok(!['。', '，', '；'].some(p => rn.endsWith(p) && rn.indexOf(p) === rn.length - 1 && rn.length < 8), 'PUN 空集回退硬截：未做句读收缩');
  } finally {
    for (const p of backup) PUN.add(p);
  }
  const rr = safeCut('第一句很短。第二句超长内容继续延伸', 10);
  ok(rr === '第一句很短。', '恢复后句读截断仍生效');
}

if (bad) { console.error(`✗ ${bad} 例失败`); process.exit(1); }
console.log('✅ safeCut 单测 11 例全过（含负向 monkey-patch）');
