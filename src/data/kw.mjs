/* 长尾关键词页数据：日期 × 平台 × 形容词 × 网名/昵称/名字
   所有名字均取自 index.mjs 的 CATS 真实词库，不编造热度数据 */
import { CATS } from './index.mjs';
import { seededShuffle } from './daily.mjs';

const cats = Object.fromEntries(CATS.map(c => [c.id, c]));

export const PLATFORMS = {
  douyin: { name: '抖音', tip: '抖音昵称讲究一眼记住：4-7 个字最有记忆点，带情绪或画面感的更容易被评论区艾特，改名的频率也高，适合定期换新。' },
  weixin: { name: '微信', tip: '微信昵称偏长期稳定，同事和家人都看得到：两到四个字、干净不俗气最稳妥，避免过长的符号堆砌，否则通讯录里显示不全。' },
  xhs: { name: '小红书', tip: '小红书昵称吃"人设感"：软萌系、生活方式系的名字容易被记住，和头像、简介风格统一整套更吸粉。' },
  /* —— 手游 —— */
  wangzhe: { name: '王者荣耀', tip: '王者荣耀名字讲究气场和辨识度：2-5 个字最适合对局内显示，霸气或诗意都吃香，但注意官方会对敏感词和特殊符号做限制，纯中文最稳。', catIds: ['cool', 'chuuni'], n: 20 },
  yuanshen: { name: '原神', tip: '原神玩家昵称吃世界观氛围：带自然意象（星、月、风、渊）的名字和游戏气质最搭，两到四个字，避免生造词。', catIds: ['fresh', 'ancient'], n: 20 },
  /* —— 网游 —— */
  lol: { name: '英雄联盟', tip: '英雄联盟 ID 要一眼有攻击性或美感：冷调短词和国风词都流行，注意大区重名率高，加一个字的变体更容易注册成功。', catIds: ['cool', 'ancient'], n: 20 },
  mhxy: { name: '梦幻西游', tip: '梦幻西游名字偏古典：诗意、侠气、带故事感的词最搭这个游戏的画风，三个字上下最经典。', catIds: ['ancient', 'fresh'], n: 20 },
  /* —— 社交平台 —— */
  weibo: { name: '微博', tip: '微博昵称允许长一些：带话题感的名字容易蹭热点，但长期用还是简洁为主，方便被@和搜索。', catIds: ['funny', 'fresh'], n: 20 },
  qq: { name: 'QQ', tip: 'QQ 昵称自由度最高：可以卖萌、可以中二、可以沙雕，年轻用户换得勤，符合当下心情的比"完美"的更重要。', catIds: ['cute', 'funny'], n: 20 },
  /* —— 英语 —— */
  english: { name: '英文', tip: '英文名讲究好读好记：两三个音节最佳，含义积极但不烂大街（Luna/Sky 这类已经撞车严重），小众词根更有辨识度。', catIds: ['en'], n: 20 },
};

export const ADJS = {
  best: { name: '最好听', line: '好听的核心是音律：声调有起伏、尾音开口的字读起来更顺，例如"南栀""晚风""听澜"这类收在鼻音或开口音上的词。', catIds: ['fresh', 'ancient'] },
  handsome: { name: '最帅', line: '帅的核心是克制和留白：短字、冷调、画面开阔的词气场更强，例如"破晓""独行""潮汐"，越简单越有力量感。', catIds: ['cool', 'chuuni'] },
  cute: { name: '最萌', line: '萌的核心是熟悉感：食物、小动物、叠字最容易让人会心一笑，例如"小奶糖""芋圆""桃桃"，自带亲和力。', catIds: ['cute'] },
};

/* 10 个落地组合：slug = kw-序号，逐条人工策划的日期/平台/形容词交叉 */
export const KW_PAGES = [
  { slug: 'kw-20270101-douyin-best', iso: '2027-01-01', date: '2027年1月1日', festival: '元旦', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-20270101-weixin-cute', iso: '2027-01-01', date: '2027年1月1日', festival: '元旦', platform: 'weixin', adj: 'cute', type: '昵称' },
  { slug: 'kw-20270115-xhs-best', iso: '2027-01-15', date: '2027年1月15日', festival: '', platform: 'xhs', adj: 'best', type: '网名' },
  { slug: 'kw-20270206-douyin-handsome', iso: '2027-02-06', date: '2027年2月6日', festival: '春节', platform: 'douyin', adj: 'handsome', type: '网名' },
  { slug: 'kw-20270214-weixin-best', iso: '2027-02-14', date: '2027年2月14日', festival: '情人节', platform: 'weixin', adj: 'best', type: '昵称' },
  { slug: 'kw-20270308-xhs-cute', iso: '2027-03-08', date: '2027年3月8日', festival: '妇女节', platform: 'xhs', adj: 'cute', type: '网名' },
  { slug: 'kw-20270404-douyin-best', iso: '2027-04-04', date: '2027年4月4日', festival: '清明', platform: 'douyin', adj: 'best', type: '昵称' },
  { slug: 'kw-20270520-weixin-handsome', iso: '2027-05-20', date: '2027年5月20日', festival: '520', platform: 'weixin', adj: 'handsome', type: '网名' },
  { slug: 'kw-20270601-xhs-cute', iso: '2027-06-01', date: '2027年6月1日', festival: '儿童节', platform: 'xhs', adj: 'cute', type: '昵称' },
  { slug: 'kw-20271001-douyin-best', iso: '2027-10-01', date: '2027年10月1日', festival: '国庆', platform: 'douyin', adj: 'best', type: '网名' },
];


/* —— 手游专题（首批 2 条）—— */
KW_PAGES.push(
  { slug: 'kw-20270101-wangzhe-best', iso: '2027-01-01', date: '2027年1月1日', festival: '元旦', platform: 'wangzhe', adj: 'best', type: '名字' },
  { slug: 'kw-20270101-yuanshen-handsome', iso: '2027-01-01', date: '2027年1月1日', festival: '元旦', platform: 'yuanshen', adj: 'handsome', type: '名字' },
);

/* —— 第二批：热门节日补齐 + 每周固定档（weekly: 5=周五）—— */
KW_PAGES.push(
  { slug: 'kw-20270214-douyin-best', iso: '2027-02-14', date: '2027年2月14日', festival: '情人节', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-20270214-xhs-cute', iso: '2027-02-14', date: '2027年2月14日', festival: '情人节', platform: 'xhs', adj: 'cute', type: '网名' },
  { slug: 'kw-20271224-weixin-cute', iso: '2027-12-24', date: '2027年12月24日', festival: '平安夜', platform: 'weixin', adj: 'cute', type: '昵称' },
  { slug: 'kw-20271224-douyin-best', iso: '2027-12-24', date: '2027年12月24日', festival: '平安夜', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-20271225-xhs-best', iso: '2027-12-25', date: '2027年12月25日', festival: '圣诞节', platform: 'xhs', adj: 'best', type: '网名' },
  { slug: 'kw-20271231-douyin-handsome', iso: '2027-12-31', date: '2027年12月31日', festival: '跨年夜', platform: 'douyin', adj: 'handsome', type: '网名' },
  { slug: 'kw-20271231-weixin-best', iso: '2027-12-31', date: '2027年12月31日', festival: '跨年夜', platform: 'weixin', adj: 'best', type: '昵称' },
  { slug: 'kw-20280101-douyin-best', iso: '2028-01-01', date: '2028年1月1日', festival: '元旦', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-20280101-weixin-cute', iso: '2028-01-01', date: '2028年1月1日', festival: '元旦', platform: 'weixin', adj: 'cute', type: '昵称' },
  { slug: 'kw-20280101-xhs-best', iso: '2028-01-01', date: '2028年1月1日', festival: '元旦', platform: 'xhs', adj: 'best', type: '网名' },
  { slug: 'kw-20270701-douyin-best', iso: '2027-07-01', date: '2027年7月1日', festival: '暑假开始', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-20270801-xhs-cute', iso: '2027-08-01', date: '2027年8月1日', festival: '暑假', platform: 'xhs', adj: 'cute', type: '昵称' },
  { slug: 'kw-20270808-xhs-best', iso: '2027-08-08', date: '2027年8月8日', festival: '七夕', platform: 'xhs', adj: 'best', type: '网名' },
  { slug: 'kw-20270901-weixin-best', iso: '2027-09-01', date: '2027年9月1日', festival: '开学日', platform: 'weixin', adj: 'best', type: '网名' },
  { slug: 'kw-20270910-xhs-handsome', iso: '2027-09-10', date: '2027年9月10日', festival: '教师节', platform: 'xhs', adj: 'handsome', type: '网名' },
  { slug: 'kw-20271001-weixin-cute', iso: '2027-10-01', date: '2027年10月1日', festival: '国庆', platform: 'weixin', adj: 'cute', type: '昵称' },
  { slug: 'kw-20271111-douyin-handsome', iso: '2027-11-11', date: '2027年11月11日', festival: '双十一', platform: 'douyin', adj: 'handsome', type: '网名' },
  { slug: 'kw-20280126-douyin-handsome', iso: '2028-01-26', date: '2028年1月26日', festival: '春节', platform: 'douyin', adj: 'handsome', type: '网名' },
  { slug: 'kw-weekly-friday-douyin-best', weekly: 5, date: '每周五', festival: '', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-weekly-friday-xhs-cute', weekly: 5, date: '每周五', festival: '', platform: 'xhs', adj: 'cute', type: '昵称' },
);


/* —— 第三批：周末档（weekly: 6=周六 7=周日）—— */
KW_PAGES.push(
  { slug: 'kw-weekly-saturday-douyin-best', weekly: 6, date: '每周六', festival: '', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-weekly-saturday-xhs-cute', weekly: 6, date: '每周六', festival: '', platform: 'xhs', adj: 'cute', type: '昵称' },
  { slug: 'kw-weekly-saturday-xhs-best', weekly: 6, date: '每周六', festival: '', platform: 'xhs', adj: 'best', type: '网名' },
  { slug: 'kw-weekly-sunday-douyin-cute', weekly: 7, date: '每周日', festival: '', platform: 'douyin', adj: 'cute', type: '昵称' },
  { slug: 'kw-weekly-sunday-douyin-best', weekly: 7, date: '每周日', festival: '', platform: 'douyin', adj: 'best', type: '网名' },
  { slug: 'kw-weekly-sunday-xhs-cute', weekly: 7, date: '每周日', festival: '', platform: 'xhs', adj: 'cute', type: '网名' },
);

/* —— 每日自动扩量页（scripts/gen-kw-daily.mjs 产出，kwAuto.json）—— */
import fs from 'node:fs';
import path from 'node:path';
const AUTO_PATH = path.resolve(process.cwd(), 'src/data/kwAuto.json');
if (fs.existsSync(AUTO_PATH)) {
  try {
    const autoEntries = JSON.parse(fs.readFileSync(AUTO_PATH, 'utf8'));
    KW_PAGES.push(...autoEntries);
  } catch (e) {
    console.warn('kwAuto.json 解析失败，忽略 auto 页:', e.message);
  }
} else if (!AUTO_PATH.includes('dist')) {
  console.warn('kwAuto.json 不存在，跳过 auto 页:', AUTO_PATH);
}

export function kwBuild(p) {
  /* 构建期倒计时（北京时区）：d=0 当天，正数=还有 N 天，负数=已过 N 天 */
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target, days;
  if (p.weekly) {
    const wd = now.getDay() === 0 ? 7 : now.getDay();
    days = (p.weekly - wd + 7) % 7;
  } else {
    const [y, mo, d] = p.iso.split('-').map(Number);
    target = new Date(y, mo - 1, d);
    days = Math.round((target - today) / 86400000);
  }
  const platform = PLATFORMS[p.platform];
  const adj = ADJS[p.adj];
  const poolIds = platform.catIds || adj.catIds;
  const n = p.n || platform.n || 12;
  /* 更大候选池 + 确定性洗牌：同主题不同页面不再总是前 N 个名字 */
  const names = seededShuffle(
    poolIds.flatMap(cid => cats[cid].words).filter(w => [...w].length <= 7),
    p.slug + '·names'
  ).slice(0, n);
  /* 内容分层：按平台族分池（游戏族/社交族/通用）各 6 段，确定性选取，防模板同构 */
  const FAMILY = { wangzhe: 'game', yuanshen: 'game', lol: 'game', mhxy: 'game', weibo: 'social', qq: 'social', douyin: 'social', xhs: 'social', weixin: 'social', english: 'common' };
  const POOLS = {
    game: [
      `在${platform.name}里，${p.type}是队友对你的第一印象：加载界面上就一行字，两到四个字最耐看——太长会被截断，太短容易撞车。`,
      `${platform.name}改名有冷却期（通常是几天一次），所以别在输了比赛情绪上头时乱改：先从上面的候选里收藏三个，冷静下来再定。`,
      `${platform.name}的${p.type}重名率比社交平台高得多——热门词几乎全被注册，从列表里挑一个再加个变体字，注册成功率会高很多。`,
      `打游戏用的${p.type}，气质要和你常玩的英雄/角色呼应：玩刺客的用冷调短词，玩辅助的用柔和词——名字和玩法自洽，队友的信任感都会不一样。`,
      `${platform.name}里带特殊符号的${p.type}虽然花哨，但队友打字报你位置时会很痛苦：纯中文名才是对团队友好的选择。`,
      `赛季初是${platform.name}改${p.type}的高峰期——赛季重置带来的"新开始"心态会让好名字更容易被记住，这个时间点换名性价比最高。`,
    ],
    social: [
      `${platform.name}的${p.type}会跟着你的内容一起被看见：转发、评论、被搜索时名字都在场，所以它更像个人品牌的第一行，而不只是一个代号。`,
      `在${platform.name}改${p.type}前先搜一下这个词——如果搜出来一堆同款账号，说明撞车严重；换个意象重写一遍，搜索时的辨识度立刻不同。`,
      `${platform.name}用户改${p.type}的频率大约是每季度一次：跟着换头像、改简介一起做，整套视觉统一，比单改名字的路人观感强得多。`,
      `${platform.name}的${p.type}长度有个隐形分界：超过 8 个字在部分列表页会被折叠显示，信息量最大的写法是"主体 2-4 字 + 一个情绪后缀"。`,
      `如果${platform.name}账号主要给熟人看，${p.type}可以带一点只有朋友懂的梗；如果面向陌生人，纯气质型的名字转发时才不会尴尬。`,
      `${platform.name}改${p.type}最忌讳"为了特别而特别"：生僻字、乱码、超长符号串会让别人想@你时找不到你——可读性永远排在独特性前面。`,
    ],
    common: [
      `挑${p.type}有个通用的"三天法则"：选出三个候选轮流用三天，每天问自己一次"念出来顺不顺口、别人叫起来尴不尴尬"，最后留下的那个往往能用半年以上。`,
      `改${p.type}不必一步到位：先收藏三五个候选（本页的收藏按钮就是干这个的），放两天再回头看，第一眼的兴奋褪去后还喜欢的才是真合适。`,
      `${p.type}的气质和你的头像、签名是一套系统：同一个意象在名字里出现、在签名里呼应，记忆度比三个各说各话的元素加起来还高。`,
      `好${p.type}的检验标准很简单——别人能不能一次记住、二次转述：把候选念给朋友听，对方能原样复述的，就是及格线以上的名字。`,
      `${p.type}不怕普通，怕的是普通又别扭：一个干净顺口的常见结构，比一个硬凑的"独特"结构在长期使用中舒服得多。`,
      `换${p.type}的最佳时机是你对现有名字产生轻微厌倦的时候——这时候新名字的"新鲜感红利"最大，也最容易坚持用下去。`,
    ],
  };
  const pool = POOLS[FAMILY[p.platform] || 'common'];
  const h = [...p.slug].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 0);
  const extra = pool[h % pool.length].replace('{platform}', platform.name).replace('{adj}', adj.name);
  const WDAY = { 5: '周五', 6: '周六', 7: '周日' };
  const weeklyVibe = p.weekly === 5 ? '每到周五晚上'
    : p.weekly === 6 ? '周六要出门，名字先换'
    : p.weekly === 7 ? '周日晚上收收心，顺手换个新名字迎接新一周'
    : '';
  return { ...p, days, nCount: p.n || platform.n || 0, extra, weeklyName: p.weekly ? WDAY[p.weekly] : '', weeklyVibe, platformName: platform.name, platformTip: platform.tip, adjName: adj.name, adjLine: adj.line, names };
}

export function kwBySlug(slug) {
  const p = KW_PAGES.find(x => x.slug === slug);
  return p ? kwBuild(p) : null;
}
