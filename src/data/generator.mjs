import { CATS } from './index.mjs';
import { seededShuffle } from './daily.mjs';

/* 网名生成器：构建期预生成 风格×字数 组合页的全部候选池 */
export const LEN_LABELS = { 1: '单字', 2: '两个字', 3: '三个字' };

export function genCombos(){
  return CATS.flatMap(c => [1, 2, 3].map(len => ({ cat: c, len })));
}

/* 候选池：该风格词库中正好 len 字的真实词（lib=true，链详情页）+ 用风格用字组合出的新词（lib=false，链分类页） */
export function genPool(cat, len){
  const pool = [];
  const seen = new Set();
  for (const w of cat.words){
    if ([...w].length === len){ pool.push({ n: w, lib: true }); seen.add(w); }
  }
  const chars = [...new Set(cat.words.flatMap(w => [...w]))].filter(ch => /[\u4e00-\u9fa5]/.test(ch));
  for (let r = 0; r < 8 && pool.length < 60 && chars.length >= len; r++){
    const sh = seededShuffle(chars, cat.id + '·' + len + '·轮' + r);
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
