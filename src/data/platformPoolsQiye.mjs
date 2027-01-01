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
  '瑞盈', '恒基', '佳诚', '明诚', '联丰', '景明', '万鼎', '泰升',
  '伟诚', '华兴', '隆盛', '顺泰', '云翔', '广泰', '金源', '利达',
  '中泰', '正合', '永信', '长裕', '冠恒', '骏腾', '驰远', '丰盈',
  /* 二期字号：全部由既有字典字合成，零新增字典负担 */
  '泰恒', '金泰', '华恒', '瑞隆', '云泰', '星源', '桥丰', '嘉盈',
  '元恒', '银盛', '百恒', '东泰', '和信', '长泰', '永昌', '兴源',
  '天隆', '同信', '启泰', '博恒', '宏远', '锐泰', '汇泰', '明恒',
  '青泰', '捷恒', '通源', '安泰', '跃丰', '朗泰', '锦盛', '恒远',
  '广盈', '康泰', '源盛', '铭远', '云锦', '骏泰', '拓恒', '万信',
  '合泰', '顺恒', '盈丰', '隆泰', '诚泰', '瑞源', '嘉源', '元泰',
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
/* 城市专属行业词集：本地服务业 8 词（与 INDS/REG_INDS 完全不相交），按城市气质错位配给 */
const CITY_INDS = ['会展', '文旅', '家政', '婚庆', '民宿', '康养', '研学', '宠物'];
export const QIYE_REGIONS = Object.fromEntries(REGIONS.map(r => [
  r.id,
  r.cities.flatMap(city => r.brands.map(b => city + b + REG_INDS[[...b].reduce((s, c) => s + c.charCodeAt(0), 0) % 6])),
]));

/* 省级公司：省名 × 滑窗字号 × 行业词。字号环 72（BRANDS[48..120)），12 省步长 6 滑窗各取 12：
   相邻省重叠 6 个字号但全名因省名前缀必然不同；四区城市段（0..48）与省环完全不重叠。 */
const PROV_RING = BRANDS.slice(48);
const PROVINCES = [
  { id: 'zhejiang', name: '浙江' },
  { id: 'guangdong', name: '广东' },
  { id: 'hebei', name: '河北' },
  { id: 'sichuan', name: '四川' },
  { id: 'jiangsu', name: '江苏' },
  { id: 'fujian', name: '福建' },
  { id: 'henan', name: '河南' },
  { id: 'hubei', name: '湖北' },
  { id: 'hunan', name: '湖南' },
  { id: 'shaanxi', name: '陕西' },
  { id: 'anhui', name: '安徽' },
  { id: 'liaoning', name: '辽宁' },
].map((r, i) => ({ ...r, brands: PROV_RING.slice(i * 6).concat(PROV_RING.slice(0, i * 6)).slice(0, 12) }));
const PROV_INDS = ['科技', '商贸', '咨询', '文化'];
export const QIYE_PROVINCES = Object.fromEntries(PROVINCES.map(r => [
  r.id,
  r.brands.flatMap(b => PROV_INDS.map(ind => r.name + b + ind)),
]));

export const QIYE_POOLS = { gongsi: QIYE_GONGSI, getihu: QIYE_GETIHU, ...QIYE_REGIONS, ...QIYE_PROVINCES };

/* 城市独立平台：40 城 × 归属区域字号段 × 行业词，确定性生成。
   平台键 city-{拼音}；省环字号（BRANDS[48..)）专属城市段，城市间字号经省环错开。 */
const CITY_PINS = {
  east: { shanghai: '上海', hangzhou: '杭州', suzhou: '苏州', nanjing: '南京', ningbo: '宁波', wuxi: '无锡', wenzhou: '温州', changzhou: '常州', hefei: '合肥', qingdao: '青岛' },
  south: { shenzhen: '深圳', guangzhou: '广州', dongguan: '东莞', foshan: '佛山', xiamen: '厦门', fuzhou: '福州', zhuhai: '珠海', zhongshan: '中山', huizhou: '惠州', quanzhou: '泉州' },
  north: { beijing: '北京', tianjin: '天津', shijiazhuang: '石家庄', taiyuan: '太原', shenyang: '沈阳', changchun: '长春', zhengzhou: '郑州', jinan: '济南', tangshan: '唐山', yantai: '烟台' },
  west: { chengdu: '成都', chongqing: '重庆', xian: '西安', kunming: '昆明', guiyang: '贵阳', lanzhou: '兰州', nanning: '南宁', nanchang: '南昌', lasa: '拉萨', yinchuan: '银川' },
};
export const QIYE_CITY_PINS = CITY_PINS;
export const QIYE_CITY_PLATFORMS = Object.fromEntries(
  Object.entries(CITY_PINS).flatMap(([rid, cities], ri) =>
    Object.entries(cities).map(([pin, city], ci) => [
      'city-' + pin,
      {
        name: city + '公司',
        /* 60 词/城：12 字号 × 5 城市专属行业词（CITY_INDS 8 词 (j*3+k)%8 轮转取 5，
           全局城市序 ri*10+ci 起始错位——同区相邻城市行业气质不同），与区域/省级池零同形 */
        words: REGIONS.find(r => r.id === rid).brands.flatMap((b, j) =>
          [0, 1, 2, 4, 6].map(k => city + b + CITY_INDS[(ri * 10 + ci + j * 3 + k) % 8])),
        tip: `${city}公司起名讲究本地扎根感：${city} + 两字字号 + 行业词，本地客户搜索一眼认出，字号跟着所属区域段走，重名率天然更低。`,
        n: 20,
        maxLen: 10,
      },
    ])
  )
);

/* 地域聚合视图数据：省（平台页链接）→ 城市（城市页链接）两列导航 */
export const QIYE_GEO = {
  provinces: PROVINCES.map(r => ({ id: r.id, name: r.name })),
  cities: Object.fromEntries(REGIONS.map(r => [
    r.id,
    r.cities.map(city => ({ name: city, pin: Object.entries(CITY_PINS[r.id]).find(([, n]) => n === city)[0] })),
  ])),
  regionNames: { east: '华东公司', south: '华南公司', north: '华北公司', west: '西南公司' },
};
