/* title-quality.json 结构校验器（audit-titles 写 / check-expand 读，单点共享） */
export const QUALITY_KEYS = ['generatedAt', 'pages', 'gates', 'dist', 'allGreen'];
export const GATE_KEYS = ['titleOver', 'titleDup', 'descDup', 'descOver'];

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
  for (const k of GATE_KEYS) if (q.gates[k].ok !== (q.gates[k].count === 0)) return `gates.${k}.ok 与 count 矛盾`;
  if (q.allGreen !== GATE_KEYS.every(k => q.gates[k].ok)) return 'allGreen 与 gates 状态矛盾';
  return null;
}
