/* title-quality.json 结构校验器（audit-titles 写 / check-expand 读，单点共享） */
export const QUALITY_KEYS = ['generatedAt', 'pages', 'gates', 'dist', 'allGreen', 'history'];
export const GATE_KEYS = ['titleOver', 'titleDup', 'descDup', 'descOver'];
export const HISTORY_MAX = 30;

/** 历史轨迹追加：保留最近 HISTORY_MAX 条，最新在末尾（audit-titles 每次写盘前调用） */
export function pushHistory(oldHistory, entry) {
  return [...(Array.isArray(oldHistory) ? oldHistory : []), entry].slice(-HISTORY_MAX);
}

/** 质量趋势计算（日报消费）：history → {total, redCount, lastRedAt, maxCounts} */
export function qualityTrend(history) {
  const h = Array.isArray(history) ? history : [];
  const maxCounts = {};
  for (const k of GATE_KEYS) maxCounts[k] = 0;
  let redCount = 0, lastRedAt = null;
  for (const e of h) {
    if (!e) continue;
    for (const k of GATE_KEYS) if (typeof e.counts?.[k] === 'number') maxCounts[k] = Math.max(maxCounts[k], e.counts[k]);
    if (e.allGreen === false) { redCount++; lastRedAt = e.at; }
  }
  return { total: h.length, redCount, lastRedAt, maxCounts };
}
/** 返回错误信息字符串；合法返回 null */
export function validateQuality(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return '非对象';
  const missing = QUALITY_KEYS.filter(k => !(k in q));
  if (missing.length) return '缺字段 ' + missing.join(',');
  if (typeof q.pages !== 'number' || q.pages <= 0) return 'pages 非正数';
  if (typeof q.allGreen !== 'boolean') return 'allGreen 非布尔';
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(String(q.generatedAt))) return 'generatedAt 非 ISO 时间戳';
  if (!q.gates || typeof q.gates !== 'object') return 'gates 缺失';
  for (const k of GATE_KEYS) {
    const g = q.gates[k];
    if (!g || typeof g.count !== 'number' || typeof g.ok !== 'boolean') return `gates.${k} 结构错误`;
  }
  if (!q.dist || typeof q.dist.titleWidth?.median !== 'number' || typeof q.dist.descWidth?.max !== 'number') return 'dist 宽度分布结构错误';
  if (!Array.isArray(q.history) || q.history.length < 1 || q.history.length > HISTORY_MAX) return `history 缺失或条数越界（1-${HISTORY_MAX}）`;
  for (const h of q.history) {
    if (!h || typeof h.allGreen !== 'boolean' || !/^\d{4}-\d{2}-\d{2}T/.test(String(h.at)) || !h.counts) return 'history 条目结构错误';
    if (GATE_KEYS.some(k => typeof h.counts[k] !== 'number')) return 'history 条目 counts 结构错误';
  }
  if (q.history.length && q.history[q.history.length - 1].at !== q.generatedAt) return 'history 末条与 generatedAt 不一致';
  for (const k of GATE_KEYS) if (q.gates[k].ok !== (q.gates[k].count === 0)) return `gates.${k}.ok 与 count 矛盾`;
  if (q.allGreen !== GATE_KEYS.every(k => q.gates[k].ok)) return 'allGreen 与 gates 状态矛盾';
  return null;
}
