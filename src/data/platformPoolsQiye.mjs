/* 企业组专属词库（公司/个体户/分区域公司）——确定性生成，无随机数。
   词形约定：公司=两字字号+行业词；个体户=人味前缀+业态词；区域=城市+字号+行业词。
   全部为常见真实构词模式，不含真实在册企业名，不编造任何经营数据。 */
const BRANDS = [
  '云启', '恒昌', '瑞和', '泰岳', '晟远', '泓达', '星桥', '澄川',
  '中恒', '嘉信', '华策', '元亨', '金诺', '银丰', '百川', '东盛',
  '和光', '伟业', '长兴', '永泰', '兴隆', '天成', '同舟', '启航',
  '博远', '宏图', '锐进', '立信', '汇金', '明朗', '青禾', '捷诚',
  '通达', '安然', '跃升', '朗行',
  '锦程', '恒信', '广厦', '瑞丰', '泰和', '康源', '铭泰', '云帆',
  '骏业', '拓新', '万合', '顺捷',
  /* 省级维度专用字号段（四省各 12，互相错开，且与城市区段不重叠） */
  '瑞盈', '恒基', '佳诚', '明诚', '联丰', '景明', '万鼎', '泰升',
  '伟诚', '华兴', '隆盛', '顺泰', '云翔', '广泰', '金源', '利达',
  '中泰', '正合', '永信', '长裕', '冠恒', '骏腾', '驰远', '丰盈',
];
const INDS = ['科技', '建材', '商贸', '咨询', '文化', '物流', '餐饮', '贸易'];

/* 公司：每个字号配 3 个不重复行业词（确定性轮转），36×3=108 → 取 100 */
export const QIYE_GONGSI = BRANDS.flatMap((b, i) => {
  const a = INDS[i % 8], c = INDS[(i * 3 + 5) % 8], e = INDS[(i * 5 + 2) % 8];
  return [b + a, b + c, b + e];
}).slice(0, 100);

/* 个体户：人味前缀 × 业态词（错位配对），25×4=100 */
const GE_PREFIX = [
  '老王', '阿芳', '老陈', '阿明', '老李', '大顺', '利民', '春英',
  '双喜', '桂香', '顺发', '幸福', '惠民', '和顺', '金升', '老街',
  '巧手', '晨光', '福临', '好邻居', '川味', '慢时光', '拾光', '悦居', '小马',
];
const GE_SUFFIX = [
  '百货', '小吃', '果业', '杂货', '五金', '裁缝', '花坊', '药店',
  '面馆', '汽配', '婚品', '书屋', '糕点', '水站', '洗衣', '文具',
  '布艺', '超市', '咖啡', '茶行', '家政', '理发', '烘焙', '果蔬',
];
export const QIYE_GETIHU = GE_PREFIX.flatMap((p, i) =>
  [0, 7, 13, 19].map(k => p + GE_SUFFIX[(i * 5 + k) % 24])
).filter((w, i, a) => a.indexOf(w) === i);

/* 分区域公司：城市 × 字号 × 行业词（确定性生成，区域间城市不重叠） */
const REGIONS = [
  { id: 'east', cities: ['上海', '杭州', '苏州', '南京', '宁波', '无锡', '温州', '常州', '合肥', '青岛'], brands: BRANDS.slice(0, 12) },
  { id: 'south', cities: ['深圳', '广州', '东莞', '佛山', '厦门', '福州', '珠海', '中山', '惠州', '泉州'], brands: BRANDS.slice(12, 24) },
  { id: 'north', cities: ['北京', '天津', '石家庄', '太原', '沈阳', '长春', '郑州', '济南', '唐山', '烟台'], brands: BRANDS.slice(24, 36) },
  { id: 'west', cities: ['成都', '重庆', '西安', '昆明', '贵阳', '兰州', '南宁', '南昌', '拉萨', '银川'], brands: BRANDS.slice(36, 48) },
];
const REG_INDS = ['科技', '商贸', '咨询', '建材', '文化', '贸易'];
export const QIYE_REGIONS = Object.fromEntries(REGIONS.map(r => [
  r.id,
  r.cities.flatMap(city => r.brands.map(b => city + b + REG_INDS[[...b].reduce((s, c) => s + c.charCodeAt(0), 0) % 6])),
]));

/* 省级公司：省名 × 专属字号段 × 行业词（四省字号段互不重叠） */
const PROVINCES = [
  { id: 'zhejiang', name: '浙江', brands: BRANDS.slice(48, 54) },
  { id: 'guangdong', name: '广东', brands: BRANDS.slice(54, 60) },
  { id: 'hebei', name: '河北', brands: BRANDS.slice(60, 66) },
  { id: 'sichuan', name: '四川', brands: BRANDS.slice(66, 72) },
];
const PROV_INDS = ['科技', '商贸', '咨询', '文化'];
export const QIYE_PROVINCES = Object.fromEntries(PROVINCES.map(r => [
  r.id,
  r.brands.flatMap(b => PROV_INDS.map(ind => r.name + b + ind)),
]));

export const QIYE_POOLS = { gongsi: QIYE_GONGSI, getihu: QIYE_GETIHU, ...QIYE_REGIONS, ...QIYE_PROVINCES };
