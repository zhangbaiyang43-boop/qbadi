/* safeCut — 句读感知截断：宽度不超 max（CJK=1 全角，ASCII=0.5），
   超长时优先截到 max 预算内最近的句号/分号/叹问号边界，无标点回退硬截。 */

/* PUN 导出供单测 monkey-patch（负向验证回退硬截路径用） */
export const PUN = new Set(['。', '；', '！', '？', '，', '、']);
const width = (s) => [...s].reduce((n, c) => n + (c.charCodeAt(0) > 0xff ? 1 : 0.5), 0);

export function safeCut(str, max) {
  if (!str || width(str) <= max) return str;
  let w = 0, lastPun = -1, out = [];
  for (const c of str) {
    const cw = c.charCodeAt(0) > 0xff ? 1 : 0.5;
    if (w + cw > max) break;
    w += cw;
    out.push(c);
    if (PUN.has(c)) lastPun = out.length;
  }
  /* 预算内最近标点边界（标点本身保留在结果里，且不能截在开头）；否则硬截 */
  const s = out.join('');
  return lastPun > 0 ? s.slice(0, lastPun) : s;
}

export { width as textWidth };
