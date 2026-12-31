/* 长尾关键词页数据：日期 × 平台 × 形容词 × 网名/昵称/名字
   所有名字均取自 index.mjs 的 CATS 真实词库，不编造热度数据 */
import { CATS } from './index.mjs';

const cats = Object.fromEntries(CATS.map(c => [c.id, c]));

export const PLATFORMS = {
  douyin: { name: '抖音', tip: '抖音昵称讲究一眼记住：4-7 个字最有记忆点，带情绪或画面感的更容易被评论区艾特，改名的频率也高，适合定期换新。' },
  weixin: { name: '微信', tip: '微信昵称偏长期稳定，同事和家人都看得到：两到四个字、干净不俗气最稳妥，避免过长的符号堆砌，否则通讯录里显示不全。' },
  xhs: { name: '小红书', tip: '小红书昵称吃"人设感"：软萌系、生活方式系的名字容易被记住，和头像、简介风格统一整套更吸粉。' },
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

export function kwBuild(p) {
  /* 构建期倒计时（北京时区）：d=0 当天，正数=还有 N 天，负数=已过 N 天 */
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const [y, mo, d] = p.iso.split('-').map(Number);
  const target = new Date(y, mo - 1, d);
  const days = Math.round((target - today) / 86400000);
  const platform = PLATFORMS[p.platform];
  const adj = ADJS[p.adj];
  const names = adj.catIds.flatMap(cid => cats[cid].words.slice(0, 8)).slice(0, 12);
  return { ...p, days, platformName: platform.name, platformTip: platform.tip, adjName: adj.name, adjLine: adj.line, names };
}

export function kwBySlug(slug) {
  const p = KW_PAGES.find(x => x.slug === slug);
  return p ? kwBuild(p) : null;
}
