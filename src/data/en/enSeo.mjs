/* /en/ SEO 文案单点：title/desc 生成与门禁同源（标题全角宽 ≤30 = 60 ASCII 字符，desc ≤75 全角宽）。
   页面模板与 check-expand 英文道都从这里取，禁止两边各拼一份。 */
import { textWidth } from '../safeCut.mjs';
import { enLongDate } from './enPages.mjs';

export const EN_TITLE_MAX = 30; /* 全角宽，=60 ASCII 字符 */
export const EN_DESC_MAX = 75;  /* 全角宽，=150 ASCII 字符 */

const shortDate = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** h1（不带 brand 后缀）；页面 h1 与 Article headline 同一变量注入 */
export function enHeading(p) {
  return `${p.adjName} ${p.platName} ${p.typeName} — ${enLongDate(p.iso)}`;
}

/** title：优先长日期版，超 30 全角宽降级为短日期版（September 等长月名自动兜底） */
export function enTitle(p) {
  const head = `${p.adjName} ${p.platName} ${p.typeName}`;
  const full = `${head} – ${enLongDate(p.iso)} | qbadi`;
  if (textWidth(full) <= EN_TITLE_MAX) return full;
  const short = `${head} – ${shortDate(p.iso)} | qbadi`;
  if (textWidth(short) <= EN_TITLE_MAX) return short;
  return `${head} | qbadi`;
}

/** desc：真实信息（个数+词池+日期），超 75 全角宽时按词边界截断（英文不切半个词） */
export function enDesc(p) {
  const raw = `${p.names.length} ${p.adjName.toLowerCase()} ${p.platName} ${p.typeName} from a ${p.poolSize}-name pool, dated ${enLongDate(p.iso)}. Copy-ready picks, refreshed daily.`;
  if (textWidth(raw) <= EN_DESC_MAX) return raw;
  const words = raw.split(' ');
  let out = '';
  for (const w of words) {
    const next = out ? out + ' ' + w : w;
    if (textWidth(next) > EN_DESC_MAX - 0.5) break;
    out = next;
  }
  return out.replace(/[,.;:\s]+$/, '') + '…';
}
