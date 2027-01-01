/* 长尾关键词页数据：日期 × 平台 × 形容词 × 网名/昵称/名字
   所有名字均取自 index.mjs 的 CATS 真实词库，不编造热度数据 */
import { CATS } from './index.mjs';
import { PLATFORM_POOLS } from './platformPools.mjs';
import { PLATFORM_POOLS_P1 } from './platformPoolsP1.mjs';
import { QIYE_POOLS, QIYE_CITY_PLATFORMS, QIYE_CITY_PINS } from './platformPoolsQiye.mjs';
import { XIAOHAI_NANBAO, XIAOHAI_NVBAO, XIAOHAI_RUMING } from './platformPoolsXiaohai.mjs';
import { XIAOSHUO_XUANHUAN, XIAOSHUO_DUSHI, XIAOSHUO_GUOFENG } from './platformPoolsXiaoshuo.mjs';
import { seededShuffle } from './daily.mjs';
import CHAR_MEANINGS from './charMeanings.mjs';
import ETYM from './etymologies.mjs';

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
  /* —— P0 第一批新平台（专属词库）—— */
  hepingshiying: { name: '和平精英', words: PLATFORM_POOLS.hepingshiying, tip: '和平精英名字讲究代号感：军事意象、行动代号式的两到五个字最有味道，注意对局内显示宽度，纯中文最稳。', n: 20 },
  sanjiao: { name: '三角洲行动', words: PLATFORM_POOLS_P1.sanjiao, tip: '三角洲行动名字吃战术感：行动代号、小队番号式的两到五个字最对味，硬核风格里藏一点诗意反而最出挑。', n: 20 },
  danzai: { name: '蛋仔派对', words: PLATFORM_POOLS_P1.danzai, tip: '蛋仔派对名字主打软萌：食物、叠字、小动物系的名字最搭游戏气质，圆滚滚的名字队友看了都想捏。', n: 20 },
  xingqiong: { name: '崩坏星穹铁道', words: PLATFORM_POOLS_P1.xingqiong, tip: '星穹铁道名字吃星海氛围：列车、星轨、命途意象最搭世界观，两到四个字，带一点开拓者的浪漫。', n: 20 },
  diwu: { name: '第五人格', words: PLATFORM_POOLS_P1.diwu, tip: '第五人格名字讲究哥特氛围感：庄园、旧钟、雾都意象自带神秘感，暗黑但不中二，两个字到五个字最佳。', n: 20 },
  kuaishou: { name: '快手', words: PLATFORM_POOLS.kuaishou, tip: '快手昵称讲究接地气：口语化、带烟火气的名字最圈粉，接地气不等于随便，好记又有梗才是顶级。', n: 20 },
  bilibili: { name: 'B站', words: PLATFORM_POOLS.bilibili, tip: 'B站昵称吃梗浓度：弹幕文化、番剧梗、UP主黑话信手拈来才像自己人，但太长的梗会超过显示宽度。', n: 20 },
  /* —— 企业组（公司/个体户/分区域公司）—— */
  gongsi: { name: '公司', words: QIYE_POOLS.gongsi, tip: '公司起名讲究字号大气、行业词清楚：两字字号 + 行业词是核名通过率最高的结构，生僻字和俗称反而容易被打回，先备三个候选再交材料。', n: 20, maxLen: 10 },
  getihu: { name: '个体户', words: QIYE_POOLS.getihu, tip: '个体户招牌不必端着：带点人味和烟火气的字号最圈熟客——"老王百货""阿芳小吃"这类结构，登记灵活、好记又亲切，改行换名成本也低。', n: 20, maxLen: 10 },
  'qiye-east': { name: '华东公司', words: QIYE_POOLS.east, tip: '华东公司起名带城市前缀更接地气：上海、杭州、苏州等地名 + 两字字号 + 行业词，本地客户一看就知道你扎根在哪，核名重名率也更低。', n: 20, maxLen: 10 },
  'qiye-south': { name: '华南公司', words: QIYE_POOLS.south, tip: '华南公司名字讲究开门见山：深圳、广州、东莞等城市词打头，字号取朝气足的两字组合，行业词落在实处，外贸和制造客户最认这种结构。', n: 20, maxLen: 10 },
  'qiye-north': { name: '华北公司', words: QIYE_POOLS.north, tip: '华北公司起名偏稳重大气：北京、天津、郑州等城市词 + 沉得住气的字号，京畿之地生意讲究个"正"字，名字端方能加分。', n: 20, maxLen: 10 },
  'qiye-west': { name: '西南公司', words: QIYE_POOLS.west, tip: '西南公司名字自带烟火与山水气：成都、重庆、昆明等城市词打底，字号不必过于严肃，带一点热络劲更贴本地市场。', n: 20, maxLen: 10 },
  'qiye-zhejiang': { name: '浙江公司', words: QIYE_POOLS.zhejiang, tip: '浙江公司起名要带「省字号」的体面：浙江 + 两字字号 + 行业词，面向全省生意和电商客户最合适，注册在哪个市核名都认这个结构。', n: 20, maxLen: 10 },
  'qiye-guangdong': { name: '广东公司', words: QIYE_POOLS.guangdong, tip: '广东公司名字讲究务实开扬：广东 + 两字字号 + 行业词，外贸、制造、跨境客户一看就懂，字号取口彩好的两字组合更合本地口味精。', n: 20, maxLen: 10 },
  'qiye-hebei': { name: '河北公司', words: QIYE_POOLS.hebei, tip: '河北公司起名偏稳扎稳打：河北 + 两字字号 + 行业词，环京生意讲究可靠感，字号端方、行业词写实最对路。', n: 20, maxLen: 10 },
  'qiye-sichuan': { name: '四川公司', words: QIYE_POOLS.sichuan, tip: '四川公司名字可以带点安逸劲：四川 + 两字字号 + 行业词，既要巴适亲切，也要在投标合同上显得正规，两字字号刚好两头兼顾。', n: 20, maxLen: 10 },
  'qiye-jiangsu': { name: '江苏公司', words: QIYE_POOLS.jiangsu, tip: '江苏公司起名要兼得水乡灵气与经济体面：江苏 + 两字字号 + 行业词，苏南制造业和苏北市场都认这个规矩结构。', n: 20, maxLen: 10 },
  'qiye-fujian': { name: '福建公司', words: QIYE_POOLS.fujian, tip: '福建公司名字带点海洋闯劲：福建 + 两字字号 + 行业词，鞋服茶业外贸客户一看就亲，字号取口彩足的两字最合本地味。', n: 20, maxLen: 10 },
  'qiye-henan': { name: '河南公司', words: QIYE_POOLS.henan, tip: '河南公司起名讲究中原大气：河南 + 两字字号 + 行业词，枢纽之地生意四方来，字号端方、行业词写实最稳。', n: 20, maxLen: 10 },
  'qiye-hubei': { name: '湖北公司', words: QIYE_POOLS.hubei, tip: '湖北公司名字要九省通衢的敞亮：湖北 + 两字字号 + 行业词，光电子到商贸都适用，字号响亮好记是硬指标。', n: 20, maxLen: 10 },
  'qiye-hunan': { name: '湖南公司', words: QIYE_POOLS.hunan, tip: '湖南公司名字可以带点霸蛮劲：湖南 + 两字字号 + 行业词，既要有冲劲也要在合同上正规，两字字号刚好平衡。', n: 20, maxLen: 10 },
  'qiye-shaanxi': { name: '陕西公司', words: QIYE_POOLS.shaanxi, tip: '陕西公司起名宜厚重：陕西 + 两字字号 + 行业词，十三朝故地的字号讲究压得住场，端方大气最对路。', n: 20, maxLen: 10 },
  'qiye-anhui': { name: '安徽公司', words: QIYE_POOLS.anhui, tip: '安徽公司名字科创新风与徽商底色并重：安徽 + 两字字号 + 行业词，科创企业与传统产业都适用。', n: 20, maxLen: 10 },
  'qiye-liaoning': { name: '辽宁公司', words: QIYE_POOLS.liaoning, tip: '辽宁公司名字自带老工业的底气：辽宁 + 两字字号 + 行业词，装备制造与商贸客户都认实在的名字。', n: 20, maxLen: 10 },
  /* —— 城市公司（40 城独立平台，确定性生成）—— */
  ...QIYE_CITY_PLATFORMS,
  /* —— 小孩组（男宝/女宝/乳名）—— */
  nanbao: { name: '男宝', words: XIAOHAI_NANBAO, tip: '男宝名字讲究立得住：诗词典故里取两字名，写出来端正、念起来响亮，上户口前先念给长辈听三遍不拗口再定。', n: 20 },
  nvbao: { name: '女宝', words: XIAOHAI_NVBAO, tip: '女宝名字讲究清雅有画面：草木、天光、溪月类意象从诗词里来，写在小名签上好看，长大了签文件也不幼态。', n: 20 },
  ruming: { name: '乳名', words: XIAOHAI_RUMING, tip: '乳名图个亲昵好喊：叠字、食物、节气都是现成的素材，全家叫得顺口最重要，大名正式小名撒欢，一套搭配正好。', n: 20 },
  /* —— 小说组（玄幻/都市/古风）—— */
  xuanhuan: { name: '玄幻', words: XIAOSHUO_XUANHUAN, tip: '玄幻小说名讲究设定感拉满：功法、剑诀、秘境类构词自带世界观，读者一眼就知道这是修行世界，别混入现实感词汇。', n: 20 },
  dushi: { name: '都市', words: XIAOSHUO_DUSHI, tip: '都市小说名讲究接地气：职场、租房、深夜食堂这些日常词一放进标题，读者立刻代入自己的生活，反差感就是流量。', n: 20 },
  gufeng: { name: '古风', words: XIAOSHUO_GUOFENG, tip: '古风小说名讲究名门气度：世家、封号、官职类构词自带朝代质感，用真实官制词汇比生造词更可信，读者一眼入戏。', n: 20 },
  /* —— 英语 —— */
  english: { name: '英文', tip: '英文名讲究好读好记：两三个音节最佳，含义积极但不烂大街（Luna/Sky 这类已经撞车严重），小众词根更有辨识度。', catIds: ['en'], n: 20 },
};

export const ADJS = {
  best: { name: '最好听', line: '好听的核心是音律：声调有起伏、尾音开口的字读起来更顺，例如"南栀""晚风""听澜"这类收在鼻音或开口音上的词。', catIds: ['fresh', 'ancient'] },
  handsome: { name: '最帅', line: '帅的核心是克制和留白：短字、冷调、画面开阔的词气场更强，例如"破晓""独行""潮汐"，越简单越有力量感。', catIds: ['cool', 'chuuni'] },
  cute: { name: '最萌', line: '萌的核心是熟悉感：食物、小动物、叠字最容易让人会心一笑，例如"小奶糖""芋圆""桃桃"，自带亲和力。', catIds: ['cute'] },
  dasha: { name: '最大气', line: '大气的核心是格局：山河、天地、江海意象和收音开阔的字读起来有分量，例如"泰岳""百川""宏图"，适合公司字号和正式场合。', catIds: ['cool', 'ancient'] },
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
  /* 平台专属词库优先（P0 新平台），否则按分类池取词；英文词放宽到 12 字母 */
  const maxLen = p.platform === 'english' ? 12 : (platform.maxLen || 7);
  const names = seededShuffle(
  (platform.words || poolIds.flatMap(cid => cats[cid].words)).filter(w => [...w].length <= maxLen),
    p.slug + '·names'
  ).slice(0, n);
  /* 内容分层：按平台族分池（游戏族/社交族/通用）各 6 段，确定性选取，防模板同构 */
  const FAMILY = { wangzhe: 'game', yuanshen: 'game', lol: 'game', mhxy: 'game', hepingshiying: 'game', sanjiao: 'game', danzai: 'game', xingqiong: 'game', diwu: 'game', weibo: 'social', qq: 'social', douyin: 'social', xhs: 'social', weixin: 'social', kuaishou: 'social', bilibili: 'social', english: 'common', gongsi: 'qiye', getihu: 'qiye', 'qiye-east': 'qiye', 'qiye-south': 'qiye', 'qiye-north': 'qiye', 'qiye-west': 'qiye', 'qiye-zhejiang': 'qiye', 'qiye-guangdong': 'qiye', 'qiye-hebei': 'qiye', 'qiye-sichuan': 'qiye', 'qiye-jiangsu': 'qiye', 'qiye-fujian': 'qiye', 'qiye-henan': 'qiye', 'qiye-hubei': 'qiye', 'qiye-hunan': 'qiye', 'qiye-shaanxi': 'qiye', 'qiye-anhui': 'qiye', 'qiye-liaoning': 'qiye', nanbao: 'xiaohai', nvbao: 'xiaohai', ruming: 'xiaohai', xuanhuan: 'xiaoshuo', dushi: 'xiaoshuo', gufeng: 'xiaoshuo', ...Object.fromEntries(Object.keys(QIYE_CITY_PLATFORMS).map(k => [k, 'qiye'])) };
  const POOLS = {
    game: [
      `在${platform.name}里，${p.type}是[[队友对你的第一印象|开局时对手的第一眼|身份卡片上最醒目的一行]]：[[加载界面上就一行字，两到四个字最耐看|太长会被截断显示，两到四字刚刚好|对局显示宽度有限，短名字永远占优]]——[[太长容易被截断，太短容易撞车|过长显示不全，过短又容易和别人重了]]。`,
      `${platform.name}改名[[有冷却期（通常是几天一次）|不能无限次改（隔几天才能再改）]]，所以[[别在输了比赛情绪上头时乱改|千万别在连败后赌气换名]]：[[先从上面的候选里收藏三个，冷静下来再定|先把候选收藏起来，隔天再看大概率有不同答案]]。`,
      `${platform.name}的${p.type}重名率比社交平台[[高得多|高一个量级]]——[[热门词几乎全被注册|顺口的组合早就被人占了]]，[[从列表里挑一个再加个变体字，注册成功率会高很多|挑个喜欢的再加一个字的变体，注册一次过]]。`,
      `打游戏用的${p.type}，[[气质要和你常玩的英雄/角色呼应|风格最好和你主玩的位子对得上]]：[[玩刺客的用冷调短词，玩辅助的用柔和词|打野用野性感的词，法师用飘逸感的词]]——[[名字和玩法自洽，队友的信任感都会不一样|人名合一，开局气氛都会顺一些]]。`,
      `${platform.name}里[[带特殊符号的${p.type}虽然花哨|符号花哨的名字看着炫]]，但[[队友打字报你位置时会很痛苦|别人想@你时找字都很费劲]]：[[纯中文名才是对团队友好的选择|干净的中文最实用]]。`,
      `[[赛季初是${platform.name}改${p.type}的高峰期|新赛季开启那几天最适合换名字]]——[[赛季重置带来的"新开始"心态会让好名字更容易被记住|大家都在换的时候，一个有辨识度的名字反而更突出]]，[[这个时间点换名性价比最高|这时候换最划算]]。`,
    ],
    social: [
      `${platform.name}的${p.type}会[[跟着你的内容一起被看见|出现在你每一条动态旁边]]：[[转发、评论、被搜索时名字都在场|点赞、被关注、被搜索它都跟着走]]，所以它[[更像个人品牌的第一行，而不只是一个代号|更像你的门牌，而不只是个称呼]]。`,
      `在${platform.name}改${p.type}前[[先搜一下这个词|先在平台内搜索看看]]——[[如果搜出来一堆同款账号，说明撞车严重|要是同款一抓一大把，就是重灾区]]；[[换个意象重写一遍，搜索时的辨识度立刻不同|换套关键词重起，辨识度马上不一样]]。`,
      `${platform.name}用户改${p.type}的频率[[大约是每季度一次|一两个月一次比较合理]]：[[跟着换头像、改简介一起做，整套视觉统一|换头像时顺手换名，风格一起变]]，[[比单改名字的路人观感强得多|整体感比单独一个名字重要]]。`,
      `${platform.name}的${p.type}长度有个[[隐形分界|隐形红线]]：[[超过 8 个字在部分列表页会被折叠显示|太长的名字在列表里会被截断]]，[[信息量最大的写法是"主体 2-4 字 + 一个情绪后缀"|"短主体 + 一个情绪尾巴"是信息量最高的写法]]。`,
      `如果${platform.name}账号[[主要给熟人看，${p.type}可以带一点只有朋友懂的梗|主要是朋友在看，名字里带个内部梗反而亲切]]；[[如果面向陌生人，纯气质型的名字转发时才不会尴尬|要是对外曝光多，气质型名字转发出去才不违和]]。`,
      `${platform.name}改${p.type}最忌讳[[为了特别而特别|为了独特硬凹]]：[[生僻字、乱码、超长符号串会让别人想@你时找不到你|生僻字和乱码符号会让人搜不到你]]——[[可读性永远排在独特性前面|先能被找到，再谈与众不同]]。`,
    ],
    qiye: [
      `给${platform.name}取${p.type}，[[工商核名是第一道坎|核名环节最讲究规矩]]：[[两字字号 + 行业词的结构通过率最高|\"字号 + 行业\"的经典结构最稳]]——[[生僻字、纯数字、英文母会被打回|字号里夹生僻字或字母，材料多半要重交]]。`,
      `${platform.name}的${p.type}重名率[[比想象中高得多|居高不下]]：[[\"恒昌\"\"瑞和\"这类顺口字号在册的很多|好念的两字字号大多已被注册]]，[[加地区词或换行业词组合，重名率立刻下降|城市词 + 字号 + 行业词的三段结构，一次过的概率大得多]]。`,
      `${p.type}的字号[[两字最优|两字最经典]]：[[笔画适中、声调有起伏，印在合同和招牌上都好看|两字字号签合同落笔干脆，挂招牌也醒目]]——[[三个字以上容易在核名系统里撞车|字号越长，重名概率越高]]。`,
      `${platform.name}的${p.type}里[[行业词要落在实处|行业词得和实际经营对上]]：[[做建材写\"建材\"、做咨询写\"咨询\"，客户一眼懂|经营什么就写什么，别为了大气乱套\"科技\"]]——[[行业词与执照经营范围一致，后续开票、投标都不折腾|名实相符，后端手续才顺]]。`,
      `如果${platform.name}是${p.type}，[[带城市词的收益很直接|地名前缀很划算]]：[[本地客户一看就知道你扎根在哪|\"杭州 + 字号 + 行业\"本地搜索占优]]，[[后续在不同城市开分号，同一字号换城市词就能复用|以后开分店，字号不动、城市词一换就是新名字]]。`,
      `${platform.name}的${p.type}定下来之前[[先查一遍在册同名|先把同名查一遍]]：[[企业信用信息公示系统按字号搜一圈|先在公示系统里搜同字号]]，[[注册商标和域名顺手一起查，避免将来被迫改名|商标和域名同步查，省得做大后被迫换名]]。`,
    ],
    xiaohai: [
      `给宝宝取${p.type}，[[念三遍是最低门槛|顺口是第一关]]：[[和姓氏连着念，声调有起有伏才好听|姓+名一起读，别全是同一声调]]——[[拗口的名字长辈记不住，孩子自己写也费劲|名字是天天要喊的，别让嗓子别扭]]。`,
      `${p.type}从诗词里取字[[自带出处和画面|有典故的名字自带故事]]：[[草木、天光、山川意象最耐长大|\"知夏\"\"望晴\"这类名字小时候好听，长大也端方]]，[[避免太幼态的字，孩子是要长大的|名字要陪人一生，别只适配婴儿期]]。`,
      `${p.type}定稿前[[先查重名率|重名查询别省掉]]：[[公安重名查询小程序输入即可|本地公安 APP 一般都能查]]，[[\"梓萱\"\"子轩\"级别的爆款要避开|年度重名榜前几名的组合慎选]]，[[想独特一点，换一个意象字就能拉开距离|换个画面字，撞名率立刻下来]]。`,
      `给宝宝取${p.type}还要[[过一遍书写关|笔画也是考题]]：[[考试写名字，笔画太多孩子吃亏|名字笔画简单，孩子写字快人一步]]，[[生僻字上户口、办证件都可能卡壳|生僻字系统里打不出来最麻烦]]——[[常用字里的好组合，比生僻字高级得多|真正的好名字藏在常用字里]]。`,
      `${p.type}和大名[[是一套系统|大名小名要呼应]]：[[大名\"知远\"、乳名\"小满\"，一套意象两个温度|正式场合用大名，家里喊乳名，各有各的亲]]——[[别让两个名字风格打架|一个端方一个软糯，搭配才完整]]。`,
      `定${p.type}的[[家庭共识法|全家表决法]]最实用：[[选出三个候选贴在冰箱上，一周后自然留下一个|每天喊一遍，喊得最顺口的就是答案]]——[[名字是喊出来的，不是想出来的|纸上的名字都要过嘴巴这一关]]。`,
    ],
    xiaoshuo: [
      `给小说取${p.type}，[[设定感是第一关|世界观要藏在名字里]]：[[功法、门派、秘境类构词自带场景|读者扫一眼标题就知道是什么世界]]——[[玄幻别混入现实感词汇，都市别硬凹古意|类型跑偏的名字，点进来也留不住]]。`,
      `${p.type}讲究[[好记好传播|书名要能口口相传]]：[[三到五字最佳，太长书城列表直接截断|标题栏宽度有限，短名吃香]]，[[意象要具体：剑冢、灯、末班车，一个词就是一个画面|抽象词堆砌不如一个具体意象]]。`,
      `给小说取${p.type}先[[去书城搜一遍|查重是必须的]]：[[和爆款撞名的书会被淹没|同名书多的赛道，新书基本没曝光]]——[[换个意象字或调换语序，立刻拉开距离|微调一个字，从同名堆里跳出来]]。`,
      `${p.type}的[[古风质感来自真实词汇|用真东西比编更可信]]：[[世家、封号、官职都是史书里现成的|琅琊、金吾、翰林这类词自带朝代感]]，[[生造词容易出戏|读者不认识的构词，代入感直接归零]]。`,
      `给小说取${p.type}还要考虑[[IP 化的延展性|书名是品牌起点]]：[[以后出有声、漫画、影视，标题要念得顺口|好念的书名才传得开]]——[[别用生僻字和英文混排|搜索和口播都会吃亏]]。`,
      `定${p.type}的[[终审法|最后一道关]]：[[把书名和简介放一起读一遍，风格要对齐|名字是钩子，简介是继续，两者气质要接上]]——[[读者三秒内被书名吸引，才会点开简介|标题的任务只有一件事：让人点进来]]。`,
    ],
    common: [
      `[[挑${p.type}有个通用的"三天法则"|有个普适的"三天法则"可以用来挑${p.type}]]：[[选出三个候选轮流用三天|挑三个候选各用一天]]，每天问自己一次[[念出来顺不顺口、别人叫起来尴不尴尬|看到它的第一眼还有没有当初的感觉]]，最后留下的那个[[往往能用半年以上|大概率能陪你很久]]。`,
      `改${p.type}不必一步到位：[[先收藏三五个候选（本页的收藏按钮就是干这个的）|先把看对眼的几个收藏起来]]，[[放两天再回头看|过两天再翻出来看]]，[[第一眼的兴奋褪去后还喜欢的才是真合适|新鲜感过了还顺眼的才是对的选择]]。`,
      `${p.type}的气质[[和你的头像、签名是一套系统|要和头像、签名组成一套]]：[[同一个意象在名字里出现、在签名里呼应|名字里的意象在签名里再出现一次]]，[[记忆度比三个各说各话的元素加起来还高|比零散元素的印象深得多]]。`,
      `好${p.type}的检验标准很简单——[[别人能不能一次记住、二次转述|听一遍能不能记住、能不能原样说给别人]]：[[把候选念给朋友听，对方能原样复述的，就是及格线以上的名字|让朋友复述一遍，八九不离十的就是好名字]]。`,
      `${p.type}[[不怕普通，怕的是普通又别扭|可以常见，但不能既常见又别扭]]：[[一个干净顺口的常见结构，比一个硬凑的"独特"结构在长期使用中舒服得多|顺口的常规款，用起来比硬凹的独特款舒服太多]]。`,
      `换${p.type}的最佳时机是[[你对现有名字产生轻微厌倦的时候|你开始对现在的名字有点腻的时候]]——[[这时候新名字的"新鲜感红利"最大|这时候换名的动力最真实]]，[[也最容易坚持用下去|新名字也最容易留下来]]。`,
    ],
  };

  const pool = POOLS[FAMILY[p.platform] || 'common'];
  const h = [...p.slug].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 0);
  const base = pool[h % pool.length];
  /* 句子级槽位化：每个 [[a|b|c]] 槽按 slug+槽序号 确定性选一个选项，同池页面段落字面也不同 */
  let slotIdx = 0;
  const extra = base.replace(/\[\[([^\]]+)\]\]/g, (_, opts) => {
    const choices = opts.split('|');
    const hh = [...(p.slug + '#' + slotIdx++)].reduce((s, c) => (s * 131 + c.charCodeAt(0)) >>> 0, 0);
    return choices[hh % choices.length];
  });
  const WDAY = { 5: '周五', 6: '周六', 7: '周日' };
  const weeklyVibe = p.weekly === 5 ? '每到周五晚上'
    : p.weekly === 6 ? '周六要出门，名字先换'
    : p.weekly === 7 ? '周日晚上收收心，顺手换个新名字迎接新一周'
    : '';
  /* 名字含义速览（双字版）：每名取首字 + 字典命中的次字，各一句释义；英文页走词源短句池 */

  const MEANINGS = {};
  if (p.platform === 'english' || p.platform === 'en') {
    for (const nm of names) {
      if (Object.keys(MEANINGS).length >= 2) break;
      if (ETYM[nm]) MEANINGS[nm] = { ch: '词源', text: ETYM[nm] };
    }
  } else {
    for (const nm of names.slice(0, 2)) {
      const chars = [...nm];
      const c1 = chars.find(ch => CHAR_MEANINGS[ch]);
      const rest = chars.filter(ch => ch !== c1 && CHAR_MEANINGS[ch]);
      const c2 = rest.find(ch => ch !== c1);
      if (c1 && c2) {
        const tail = FAMILY[p.platform] === 'game' ? `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字合起来，开局报给队友的就是这两个字的气场`
          : FAMILY[p.platform] === 'social' ? `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字放在主页，别人扫一眼就能接住你的气质`
          : FAMILY[p.platform] === 'qiye' ? `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字字号核名好过、招牌好挂，客户记一遍就忘不掉`
          : FAMILY[p.platform] === 'xiaohai' ? `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字合起来，户口本上最好看的一行字`
          : FAMILY[p.platform] === 'xiaoshuo' ? `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字合起来，书封上最抓眼的一行字`
          : `${CHAR_MEANINGS[c1]}；${CHAR_MEANINGS[c2]}——两字合体，${adj.name}的气质就立住了`;
        MEANINGS[nm] = { ch: c1 + c2, text: tail };
      }
      else if (c1) {
        const tail1 = FAMILY[p.platform] === 'game' ? `${CHAR_MEANINGS[c1]}——单字点题，加载界面那一行里最不占位的气场`
          : FAMILY[p.platform] === 'social' ? `${CHAR_MEANINGS[c1]}——单字点题，主页签名里留白最多的一格`
          : FAMILY[p.platform] === 'qiye' ? `${CHAR_MEANINGS[c1]}——单字点题，字号里最压得住场的一个字`
          : `${CHAR_MEANINGS[c1]}——单字点题，${adj.name}的气质一个字就立住了`;
        MEANINGS[nm] = { ch: c1, text: tail1 };
      }
    }
  }
  return { ...p, days, nCount: p.n || platform.n || 0, extra, meanings: MEANINGS, weeklyName: p.weekly ? WDAY[p.weekly] : '', weeklyVibe, platformName: platform.name, platformTip: platform.tip, adjName: adj.name, adjLine: adj.line, names };
}

/* hub 分组：社交/游戏/英文三大类，用户先选类、再看每日更新 */
export const KW_GROUPS = [
  { id: 'game', name: '游戏平台', icon: '🎮', desc: '王者荣耀、原神、英雄联盟、梦幻西游——游戏 ID 专用，名字要和打法对味', platforms: ['wangzhe', 'yuanshen', 'lol', 'mhxy', 'hepingshiying', 'sanjiao', 'danzai', 'xingqiong', 'diwu'] },
  { id: 'social', name: '社交平台', icon: '💬', desc: '抖音、微信、小红书、微博、QQ——头像昵称一套搭，改起来最勤的地方', platforms: ['douyin', 'weixin', 'xhs', 'weibo', 'qq', 'kuaishou', 'bilibili'] },
  { id: 'english', name: '英文网名', icon: '🌍', desc: '词源含义一次讲清——Luna、Nova、Aurora 这类小众英文名', platforms: ['english'] },
  { id: 'qiye', name: '企业与商户', icon: '🏢', desc: '公司起名、个体户字号、分区域公司名——工商核名一次过的结构都在这', platforms: ['gongsi', 'getihu', 'qiye-east', 'qiye-south', 'qiye-north', 'qiye-west', 'qiye-zhejiang', 'qiye-guangdong', 'qiye-hebei', 'qiye-sichuan', 'qiye-jiangsu', 'qiye-fujian', 'qiye-henan', 'qiye-hubei', 'qiye-hunan', 'qiye-shaanxi', 'qiye-anhui', 'qiye-liaoning', ...Object.keys(QIYE_CITY_PLATFORMS)] },
  { id: 'xiaohai', name: '小孩起名', icon: '👶', desc: '男宝、女宝、乳名——诗词典故里来，念着顺口、写着好看', platforms: ['nanbao', 'nvbao', 'ruming'] },
  { id: 'xiaoshuo', name: '小说起名', icon: '📖', desc: '玄幻、都市、古风——功法秘境、职场烟火、世家封号，设定感构词一眼入戏', platforms: ['xuanhuan', 'dushi', 'gufeng'] },
];
export const KW_GROUP_IDS = KW_GROUPS.map(g => g.id);

/* 组内专题列表：按日期倒序（每天更新在前），每周档附后；用于组页渲染 */
export function kwGroupSorted(groupId) {
  const group = KW_GROUPS.find(g => g.id === groupId);
  if (!group) return [];
  const inGroup = KW_PAGES.filter(p => group.platforms.includes(p.platform)).map(p => ({ p, kw: kwBuild(p) }));
  /* 临近日期优先：今天/倒计时小的在前，已过的沉底（与 hub 排序一致） */
  const dated = inGroup.filter(x => x.p.iso).sort((a, b) => {
    const da = a.kw.days < 0 ? 9999 : a.kw.days;
    const db = b.kw.days < 0 ? 9999 : b.kw.days;
    if (da !== db) return da - db;
    return b.p.iso.localeCompare(a.p.iso); /* 同天数（同一天多平台）按日期新在前 */
  });
  const weekly = inGroup.filter(x => !x.p.iso);
  return [...dated, ...weekly];
}

/* 平台内专题列表：临近日期优先（今天/倒计时小在前，已过沉底），每周档附后 */
export function kwPlatformSorted(platformId) {
  const items = KW_PAGES.filter(p => p.platform === platformId).map(p => ({ p, kw: kwBuild(p) }));
  const dated = items.filter(x => x.p.iso).sort((a, b) => {
    const da = a.kw.days < 0 ? 9999 : a.kw.days;
    const db = b.kw.days < 0 ? 9999 : b.kw.days;
    if (da !== db) return da - db;
    return b.p.iso.localeCompare(a.p.iso);
  });
  return [...dated, ...items.filter(x => !x.p.iso)];
}

/* hub 分页每页专题数（首页与分页页共用） */
export const KW_PER_PAGE = 60;

/* hub 专题排序：临近日期优先（已过沉底），每周固定档紧随其后——分页共用，确定性 */
export function kwHubSorted() {
  const items = KW_PAGES.map(p => ({ p, kw: kwBuild(p) }));
  const dated = items.filter(x => !x.p.weekly).sort((a, b) => {
    const da = a.kw.days < 0 ? 9999 : a.kw.days;
    const db = b.kw.days < 0 ? 9999 : b.kw.days;
    return da - db;
  });
  const weekly = items.filter(x => x.p.weekly).sort((a, b) => a.kw.days - b.kw.days);
  return [...dated, ...weekly];
}

/* 首页日期专题混排：2 个临期 + 2 个每周档 + 2 个往期/远期精选，确定性选取 */
export function kwHomePicks() {
  const s = kwHubSorted();
  const dated = s.filter(x => !x.p.weekly);
  const soon = dated.filter(x => x.kw.days >= 0 && x.kw.days <= 14).slice(0, 2);
  const weekly = s.filter(x => x.p.weekly).slice(0, 2);
  const past = dated.filter(x => x.kw.days < 0);
  const featured = past.length >= 2 ? past.slice(0, 2) : dated.slice(-2).reverse();
  const out = [];
  for (const arr of [soon, weekly, featured]) for (const x of arr) {
    if (out.length < 6 && !out.some(o => o.p.slug === x.p.slug)) out.push(x);
  }
  return out;
}

/* 字典/词源实数（构建期注入，防页面硬编码数字漂移失真） */
export const DICT_COUNTS = { names: CATS.reduce((s, c) => s + c.words.length, 0), chars: Object.keys(CHAR_MEANINGS).length, etym: Object.keys(ETYM).length };

export function kwBySlug(slug) {
  const p = KW_PAGES.find(x => x.slug === slug);
  return p ? kwBuild(p) : null;
}
