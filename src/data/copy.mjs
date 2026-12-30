/* =========================================================
   名字详情页差异化文案生成器
   原则：同一名字的文案永远确定（用名字哈希，不用 Math.random），
   不同名字走不同句式模板，避免整站页面结构雷同。
========================================================= */

/* 常用单字意象解析（全量字典见 charMeanings.mjs，未收录字回退） */
import CHAR_MEANINGS from './charMeanings.mjs';
const CHAR_FALLBACK = c => /[\u4e00-\u9fa5]/.test(c)
  ? '是常见汉字，字形干净不抢戏'
  : '是英文/符号元素，给名字带一点国际化点缀';

/* 每个分类的适用场景池（按哈希取 2 条，顺序也随哈希变化） */
const SCENES = {
  fresh:['微信昵称：日常展示清爽不刻意','小红书：配风景或生活照非常搭','豆瓣/知乎：文字社区里辨识度高','网名长期不换的话，这类耐看'],
  ancient:['古风游戏 ID：气质完全贴合','汉服圈/国风社区：语境统一','微信：低调但有记忆点','手写签名、头像搭配都有画面感'],
  cute:['女生微信/QQ：天然亲近感','宠物账号：配宠物照毫无违和','小红书日常号：软萌人设直接立住','情侣号或闺蜜号也好搭配'],
  cool:['游戏 ID：简短有力','微信：情绪不外露，克制感强','网易云/音乐社区：冷感氛围贴合','不想被看透的人很适合'],
  funny:['群聊：发消息自带喜剧效果','评论区：容易被记住和@','抖音/快手：账号人格化强','朋友间当梗用，传播快'],
  chuuni:['游戏角色名：气场全开','直播间 ID：观众一眼记住','动漫社群：语境完全匹配','开黑车队里辨识度拉满'],
  en:['全网统一昵称：英文更通用','ins 风账号：调性统一','情侣 ID：两个英文词好配对','海外平台注册也无障碍'],
  single:['极简党微信名：一个字足够','头像简单时：单字最平衡','重名率低：一个字反而独特','签字、水印都用得上'],
};

/* 4 套正文句式模板：{a: 分类, n: 名字, c1/c2: 意象解析首字含义} */
const TEMPLATES = [
  {
    fit:(a,n,x)=>`「${n}」读起来节奏干净，属于${a.name}风格里偏耐看的一类。${x}`,
    why:(a,n)=>`如果你在找的是不张扬但有余味的${a.kw}，「${n}」的调性是合适的——它不会第一时间抢眼，但在列表里停两秒就会被注意到。`,
    tip:(a,n)=>`使用建议：配一个简洁的头像效果最好，${a.name}风格忌讳元素堆叠，名字越素、画面越干净，气质越完整。`,
  },
  {
    fit:(a,n,x)=>`先说结论：「${n}」适合作为长期使用的${a.kw}。${x}`,
    why:(a,n)=>`这类${a.name}网名的好处是不依赖热点——过两年再看也不会过时，适合不想频繁换 ID 的人。`,
    tip:(a,n)=>`取${a.kw}时最忌生僻字，而「${n}」每个字都常见好打，输入法一次就能出，这是它实用性的加分项。`,
  },
  {
    fit:(a,n,x)=>`${x}所以「${n}」整体给${a.name}风格打底，气质是站得住的。`,
    why:(a,n)=>`判断一个${a.kw}好不好，可以看三点：读着顺不顺、记不记得住、和你常用平台调性搭不搭——「${n}」这三关都能过。`,
    tip:(a,n)=>`搭配建议：在${a.name}语境下，昵称、签名、头像最好同一色系，「${n}」本身克制，周边元素也保持简洁会更统一。`,
  },
  {
    fit:(a,n,x)=>`「${n}」的第一眼气质是「${a.name}」，${x}`,
    why:(a,n)=>`很多人搜${a.kw}时只看列表，忽略了"日常要念出来"这件事——「${n}」读起来不拗口，自我介绍时也自然。`,
    tip:(a,n)=>`小提醒：注册前先在目标平台搜一下重名情况，短网名重名率略高，「${n}」如果被占用，文末的替代词可以立刻顶上。`,
  },
];

/* 哈希：稳定、跨构建一致 */
export function hash(str){
  let h=0;
  for(let i=0;i<str.length;i++) h=(h*31+str.charCodeAt(i))>>>0;
  return h;
}

/* 意象解析：逐字含义；叠字名特殊处理 */
export function parseChars(name){
  return [...new Set([...name])].map(c=>({
    char:c,
    meaning: CHAR_MEANINGS[c] ?? CHAR_FALLBACK(c),
  }));
}

/* 适用场景：按哈希选 2 条并调换顺序 */
export function pickScenes(cat, name){
  const pool = SCENES[cat.id];
  const h = hash(name);
  const i = h % pool.length, j = (h>>3) % pool.length;
  const picked = i===j ? [pool[i], pool[(i+1)%pool.length]] : [pool[i], pool[j]];
  return h % 2 ? picked : [picked[1], picked[0]];
}

/* 3 个具体搭配建议（可直接复制的成品） */
export function makeCombos(name){
  const sym = ['꧁','࿐','·','ᯤ','₊'];
  const en  = ['Luna','Mute','Solo','Echo','Iris'];
  const suf = ['呀','酱','本主','先生','小姐'];
  const h = hash(name);
  return [
    { label:'加符号装饰', value: sym[h%sym.length] + name + sym[(h>>2)%sym.length] },
    { label:'中英混搭',   value: name + en[(h>>4)%en.length] },
    { label:'加语气后缀', value: name + suf[(h>>6)%suf.length] },
  ];
}

/* 同音/近义替代词：优先同分类含同字的名字，其次同字数邻居 */
export function makeAlternatives(name, cat, siblings){
  const chars = [...name];
  const share = siblings.filter(w=>w!==name && [...w].some(c=>chars.includes(c)));
  const sameLen = siblings.filter(w=>w!==name && w.length===name.length);
  const pool = [];
  for(const w of [...share, ...sameLen]){
    if(!pool.includes(w) && w!==name) pool.push(w);
    if(pool.length>=6) break;
  }
  return pool;
}

/* 组装正文：fit/why/tip 三段，按模板轮换 */
export function buildCopy(name, cat, siblings){
  const h = hash(name);
  const t = TEMPLATES[h % TEMPLATES.length];
  const parsed = parseChars(name);
  const isRepeat = parsed.length===1 && [...name].length>1;
  const x = isRepeat
    ? `叠字结构天生讨喜，「${parsed[0].char}」${parsed[0].meaning}，重复一次亲昵感直接翻倍。`
    : parsed.every(c=>/[\u4e00-\u9fa5]/.test(c.char)) && parsed.length>1
      ? `拆开看，「${parsed[0].char}」${parsed[0].meaning}，「${parsed[1].char}」${parsed[1].meaning}，两字放在一起意象完整。`
      : `「${name}」整体是${cat.name}风格里节奏感很好的结构，${parsed.map(c=>`「${c.char}」${c.meaning}`).join('，')}。`;
  return {
    templateId: h % TEMPLATES.length,
    fit: t.fit(cat, name, x),
    why: t.why(cat, name),
    tip: t.tip(cat, name),
    chars: parsed,
    scenes: pickScenes(cat, name),
    combos: makeCombos(name),
    alts: makeAlternatives(name, cat, siblings),
  };
}
