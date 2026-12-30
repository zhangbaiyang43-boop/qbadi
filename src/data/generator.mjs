import { CATS } from './index.mjs';
import { seededShuffle } from './daily.mjs';
import CHAR_MEANINGS from './charMeanings.mjs';

/* 网名生成器：构建期预生成 风格×字数 组合页的全部候选池 */
export const LEN_LABELS = { 1: '单字', 2: '两个字', 3: '三个字' };

/* 意象域聚类：按字的意象解析关键词归类，组合时尽量同意象域，减少生硬搭配 */
const DOMAIN_KEYS = [
  ['water',   ['水','溪','河','川','流','波','浪','潮','雨','露','泉','冰','雪','凉','清','澈','沉','渡','湿','润','泠','沐','浴','海','湖']],
  ['field',   ['山','野','原','峰','谷','径','路','遥','远','归','隐','尘','崖','屿','岚','陌','隅','林','岭','旷']],
  ['plant',   ['花','草','木','叶','枝','根','芽','竹','桑','篱','栖','檀','树','果','藤','苔','荷','蒲','林']],
  ['time',    ['时','年','晨','暮','晚','夜','眠','迟','故','辞','晏','晞','昙','晔','昭','晓','朝','夕','旧','往','秋','夏','冬','春','岁','昔','慢']],
  ['emotion', ['心','情','念','思','忆','恋','慕','觅','予','拾','温','稚','曼','默','恬','婉','欢','愁','孤','静','柔','澈']],
  ['object',  ['玉','器','砚','笔','墨','纸','卷','书','灯','窗','门','阶','檐','席','枕','舟','帆','琴','瑟','珩','琳','琅','珂','玦','瑾','染','佩']],
  ['light',   ['光','影','明','暗','曦','熙','灼','燃','焰','星','阳','辉','映']],
  ['sound',   ['声','音','律','歌','吟','语','鸣','笙','箫','鼓','读']],
];
function domainOf(ch){
  const m = CHAR_MEANINGS[ch] || '';
  for (const [d, keys] of DOMAIN_KEYS) if (keys.some(k => m.includes(k))) return d;
  return 'general';
}
export function genCombos(){
  return CATS.flatMap(c => [1, 2, 3].map(len => ({ cat: c, len })));
}

/* 候选池：真实词（lib=true，链详情页）优先，再用同意象域的字组合出新词（lib=false） */
export function genPool(cat, len){
  const pool = [];
  const seen = new Set();
  for (const w of cat.words){
    if ([...w].length === len){ pool.push({ n: w, lib: true }); seen.add(w); }
  }
  const chars = [...new Set(cat.words.flatMap(w => [...w]))].filter(ch => /[\u4e00-\u9fa5]/.test(ch));
  const byDomain = {};
  for (const ch of chars){ const d = domainOf(ch); (byDomain[d] ||= []).push(ch); }
  /* 同意象域内配对（质量最高），轮换种子保证跨轮不重 */
  for (let r = 0; r < 10 && pool.length < 60 && chars.length >= len; r++){
    for (const [d, list] of Object.entries(byDomain)){
      if (list.length < len) continue;
      const sh = seededShuffle(list, cat.id + '·' + len + '·' + d + '·轮' + r);
      for (let i = 0; i + len <= sh.length; i += len){
        const n = sh.slice(i, i + len).join('');
        if (!seen.has(n)){ pool.push({ n, lib: false }); seen.add(n); }
      }
      if (pool.length >= 60) break;
    }
  }
  /* 兜底：同域配不出时跨域混搭（种子轮换） */
  for (let r = 0; r < 8 && pool.length < 60 && chars.length >= len; r++){
    const sh = seededShuffle(chars, cat.id + '·' + len + '·混' + r);
    for (let i = 0; i + len <= sh.length; i += len){
      const n = sh.slice(i, i + len).join('');
      if (!seen.has(n)){ pool.push({ n, lib: false }); seen.add(n); }
    }
  }
  /* 兜底：字数组合产不出（如英文分类），用同风格任意长度的真实词补满（均带详情页） */
  if (pool.length < 24){
    for (const w of seededShuffle(cat.words, cat.id + '·' + len + '·兜底')){
      if (pool.length >= 40) break;
      if (!seen.has(w)){ pool.push({ n: w, lib: true }); seen.add(w); }
    }
  }
  return pool.slice(0, 60);
}

/* 构建期首页面固定取 batch 0 的 12 个；客户端换一批用 batch 1,2,3…（同样确定性） */
export function genBatch(pool, catId, len, batch){
  return seededShuffle(pool, catId + '·' + len + '·批' + batch).slice(0, 12);
}
