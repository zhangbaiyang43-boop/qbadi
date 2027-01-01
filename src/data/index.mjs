/* =========================================================
   数据层 + 长尾关键词组合生成器
   维护节奏：新词只改这里（或未来由 agent 自动写入 JSON），
   重建后所有分类页 / 专题页 / 名字详情页自动生效。
   词库 v2：每分类 80 词（含 2026 高频搜索词）
========================================================= */

export const CATS = [
  { id:'fresh', sig:['清风','揽月'], name:'文艺清新', icon:'🌿', kw:'文艺网名', desc:'文艺清新网名以自然意象和轻柔情绪为核心，适合喜欢安静、干净表达的人，常用于微信、小红书、豆瓣等平台。', words:['清风','浅夏','暮色','星河','初雪','远山','微光','白茶','旧梦','南山','北岛','听雨','落樱','云深','拾光','暖阳','树影','半夏','晚风','白桃','栀子','清欢','未眠','温柔','独白','小满','谷雨','青柠','暮夏','初夏','栖川','念安','屿风','慕晚','寻野','清晏','沐辰','观云','枕星','辞忧','南栀','北念','揽星','赴山','风满袖','月归人','雾中客','听风吟','晚来秋','疏影','山雾','竹里','木槿','苇岸','蝉鸣','澄澈','皓月','空谷','沐晚','素笺','花朝','霜降','苔痕','松风','云归','蓝桉','深巷','揽月','逐光','风眠','芷汀','桑落','荷风','稻香','雁回','白鹭','野原','沐白','知晚','临风'] },
  { id:'ancient', sig:['白衣','仗剑'], name:'古风诗意', icon:'🏮', kw:'古风网名', desc:'古风网名自带诗意和画面感，常见于游戏 ID、社交昵称，两字与三字的古风网名最受欢迎。', words:['白衣','青衫','红尘','流年','韶华','相思','余生','朝夕','长安','江南','故人','天涯','江湖','山河','烟雨','霜雪','孤舟','归客','故里','醉月','问剑','折枝','忘机','无归','不悔','一盏','明月','旧事','清秋','浮生','墨染','长歌','归鸿','惊鸿','阑珊','沧海','挽风','予安','疏狂','墨离','未央','孤鸿','楚歌','泠然','山鬼','扶苏','青崖','谪仙','焚香','抚琴','洛尘','江晚','宴山','归鹤','煮雪','温酒','挑灯','看剑','横舟','渡口','长亭','天青','月白','鎏金','霓裳','广袖','云鬓','眉黛','朱砂','玉簪','缥缈','借月','仗剑','书生','侠客','诗酒','清风渡月','墨染流年','半盏流年','南风渡','白鹿行','雾隐川','听澜'] },
  { id:'cute', sig:['小奶糖','芋圆'], name:'可爱软萌', icon:'🍓', kw:'可爱网名', desc:'可爱软萌网名适合女生账号、宠物账号和生活类社交平台，软萌、甜系的表达最容易让人记住。', words:['小奶糖','糯米团','芋圆','布丁','奶盖','蜜桃','甜筒','小丸子','团子','兔叽','喵喵','小熊','软糖','果冻','雪媚娘','小饼干','棉花糖','芝士','小笼包','草莓','泡芙','果酱','甜豆','糯米','小面包','奶酪','甜甜圈','桂花糕','小奶猫','桃桃','麻薯','奶芙','布蕾','双皮奶','奶黄包','豆乳','汤圆','蛋挞','提拉米苏','慕斯','焦糖','柠檬糖','跳跳糖','棒棒糖','棉花云','月亮小饼','星星泡饭','奶油小方','一只困困','小咕咕','蹦蹦','跳跳','糯叽叽','软乎乎','圆滚滚','胖墩墩','甜妹','桃酥','曲奇','华夫','松饼','舒芙蕾','波波','啵啵','三分甜','奶茶','撒娇鬼','抱抱','举高高','摸摸头','眨眼睛','哼唧','哞哞','咩咩','呱呱','汪汪','小鳄鱼','仓鼠球','小海豹','鸭鸭'] },
  { id:'cool', sig:['破晓','孤岛'], name:'高冷简约', icon:'❄️', kw:'高冷网名', desc:'高冷简约网名以短、冷、克制为特征，适合不想暴露太多情绪的用户，两个字的高冷网名搜索最多。', words:['破晓','沉默','独行','清醒','无题','空白','荒野','尘埃','冷月','孤岛','边界','静默','疏离','失温','无人区','冷感','寡言','低温','寂静','夜行','单向','陌路','归零','缄默','深渊','沉寂','旁观','雾里','零点','余温','迟暮','辞晚','屿深','雾散','逆光','深海','搁浅','失焦','断片','空城','独处','冷冽','剥离','荒原','无风','潮汐','暗涌','匿名','隐身','已读不回','勿扰','免打扰','离线','关机','断联','灰色','黑白','静音','失语','无言','冷白','极简','断舍离','空窗','落单','野猫','夜航','独奏','独幕','谢幕','散场','冷场','禁言','封存','上锁','谜底','无解','空心','失重','失眠'] },
  { id:'funny', sig:['干饭王','摆烂之王'], name:'沙雕搞笑', icon:'🤪', kw:'搞笑网名', desc:'沙雕搞笑网名自带传播属性，在群里和评论区最容易被注意到，是年轻人更换频率最高的一类。', words:['二狗子','铁憨憨','干饭王','熬夜冠军','咸鱼','摸鱼大王','起床困难户','秃头小宝贝','摆烂王','躺平大师','社恐患者','人间清醒','奶茶续命','追剧狂魔','减肥失败者','修仙选手','打工人','社畜本畜','佛系青年','拖延症晚期','睡觉冠军','网络冲浪','吃瓜群众','键盘侠','干饭人','早八人','夜猫子','奶茶精','小猪佩奇','暴躁老哥','显眼包','铲屎官','干饭魂','卷不动了','泡面头','精分现场','熬夜秃头怪','摆烂之王','翻车现场','沙雕本雕','戏精上身','柠檬精','酸菜鱼','旺仔小馒头','小懒猪','猪猪女孩','肥宅快乐水','快乐星球','冲鸭','少熬夜','黑眼圈','起飞','别拦我','躺赢选手','白日梦想家','心态崩了','血压高了','头发没了','钱包空空','月光族','吃土少女','明天再减','今日咸鱼','汽水冒泡','隔壁老王','吃瓜第一线','瓜田里的猹','吐槽大会','相声演员','段子手','戒糖失败','又熬夜了','睡到自然醒','电竞少女','一睡不起','床铺钉子户','手机依赖症','拖延本延','锦鲤本鲤','好运喷雾'] },
  { id:'chuuni', sig:['暗夜魔王','弑神者'], name:'中二热血', icon:'🔥', kw:'中二网名', desc:'中二热血网名适合游戏、动漫社群，气场全开，常见于各大游戏 ID 和直播平台昵称。', words:['暗夜魔王','星域行者','虚空之主','天选之子','逆天改命','血色黎明','苍穹之眼','死神笔记','光明圣骑士','深渊凝视者','星尘旅人','时空漫游者','无名剑圣','传说之人','魔王大人','灭世者','光之子','暗之眷属','断罪者','九尾妖狐','混沌使徒','苍穹领主','破灭之王','终焉之刻','冥王','裁决者','龙裔','弑神者','堕天使','炽天使','炎之领主','冰霜巨龙','雷神之锤','暗影猎手','血族亲王','银月狼王','圣剑使','亡灵法师','元素领主','龙魂觉醒','弑龙者','破晓之刃','曙光骑士','黄昏裁决','星际流浪者','银河护卫','虚数空间','次元裂缝','平行时空','命运改写者','时空旅者','真理之门','智慧之神','战神降临','荣耀之巅','王座之上','永恒之炎','极夜之主','深红暴君','苍白之主','静寂杀意','无双剑姬','狂战士','魔剑士','召唤师','咒印师','御灵师','封印者','解放者','叛逆者','审判日','末日回响','创世纪元','起源之火','熵灭','奇点','维度行者','星海征途','吞天之影','觉醒之刻','雷鸣使'] },
  { id:'en', sig:['Luna','Aurora'], name:'英文小众', icon:'🌐', kw:'英文网名', desc:'英文网名覆盖小众、ins 风、情侣 ID 等长尾需求，简短好记的英文词最适合做全网统一昵称。', words:['Luna','Nova','Aurora','Zenith','Echo','Nirvana','Serene','Cosmo','Muse','Kiki','Yuki','Sora','Hikari','Aria','Lyra','Orion','Vega','Zephyr','Aether','Pixel','Neon','Vesper','Solace','Mirage','Cipher','Onyx','Lumen','Quartz','Halo','Drift','Iris','Stella','Celeste','Vela','Rune','Sage','Frost','Ember','Storm','Blaze','Cove','Reef','Fable','Omen','Lark','Wren','Finch','Fern','Moss','Ivy','Aspen','Birch','Cedar','Rowan','Hazel','Juniper','Clove','Basil','Thyme','Saffron','Nutmeg','Cocoa','Mocha','Latte','Espresso','Miso','Tofu','Ramen','Ninja','Samurai','Ronin','Zen','Kai','Rei','Hana','Aki','Yumi','Nobu','Suki','Mochi','Serendipity','Komorebi','Ethereal','Limerence','Petrichor','Serein','Solitude','Dreamboat','Flechazo','Wisteria','Halcyon','Ophelia','Nebula','Tsuki','Ustinian','Nuyoah','Eliauk','Reverie','Euphoria','Mellow','Sonnet','Elysian','Selene','Aster','Lyric','Clover','Marigold','Dahlia','Cosette','Amelie','Celestia','Starling','Skylark','Moonbeam','Stardust','Whisper','Mistral','Aurelia','Lumina','Nocturne','Viola','Lilac','Juno','Opal','Quill','Sable','Solstice','Tempo','Umber','Velvet','Willow','Zinnia','Amber','Pearl','Serenade','Moonquake','Hoshino','Aozora','Achillean','Sapphic','Cottagecore','Liminal','Dreamcore','Weirdcore','Angelcore','Lovecore','Fairycore','Royalcore','Academia','Vintage','Melange','Cascade','Twilight','Daybreak','Moonrise','Sundial','Aquamarine','Lavender','Cobalt','Cerulean','Indigo','Burgundy','Terracotta','Sepia','Charcoal','Graphite','Porcelain','Cashmere','Ballad','Cadence','Refrain','Chorus','Encore','Rhapsody','Melody','Harmony','Vespers','Aureole','Corolla','Frond','Tendril','Squall','Gale','Drizzle','Nimbus','Cirrus','Cumulus','Stratus','Inkwell','Vellum','Folio','Palimpsest','Marginalia','Stanza','Prologue','Epilogue','Overture','Prelude','Interlude','Requiem'] },
  { id:'single', sig:['清','岚'], name:'单字极简', icon:'✨', kw:'单字网名', desc:'单字网名重名率低、干净利落，一个字就能表达情绪和审美，近年搜索量持续上升。', words:['清','澈','野','舟','鹿','眠','屿','汐','岚','辞','故','渡','栖','澜','沉','溯','温','迟','予','归','南','昭','砚','染','拾','隅','陌','稚','曼','默','檀','樾','汀','沫','篱','灼','黎','岫','苓','荞','柠','沁','楚','竹','川','桑','慕','觅','恬','婉','瑾','珩','玦','珂','琳','琅','瑟','筠','简','笙','箫','檐','阶','疏','遥','澹','淙','潆','潇','沛','泠','冽','凛','熙','曦','晞','晏','暮','昙','晔'] },
];

/* 长尾限定词：风格 × 限定词 的组合 = 一个 SEO 落地页 */
export const QUALIFIERS = [
  { slug:'nansheng',  title:'男生',   kw:'男生',  match:n=>/魔王|圣|王|主|剑|狂|者|人/.test(n)||n.length>=2 },
  { slug:'nvsheng',   title:'女生',   kw:'女生',  match:n=>/糖|甜|桃|兔|喵|雪|樱|梦|茶/.test(n)||n.length<=3 },
  { slug:'lianggezi', title:'两个字', kw:'两个字', match:n=>n.length===2 },
  { slug:'sangezi',   title:'三个字', kw:'三个字', match:n=>n.length===3 },
  { slug:'sigezi',    title:'四个字', kw:'四个字', match:n=>n.length>=4 },
  { slug:'jianjie',   title:'简短干净', kw:'简短干净', match:n=>n.length<=2 },
  { slug:'dai-fuhao', title:'带符号', kw:'带符号', match:()=>true },   // 渲染时给名字加符号装饰
  { slug:'xiaozhong', title:'小众',   kw:'小众',  match:n=>n.length>=3 },
];

export function buildTopics(){
  const topics=[];
  for(const c of CATS){
    for(const q of QUALIFIERS){
      const list=c.words.filter(q.match);
      if(list.length<5) continue;
      topics.push({
        slug:`${c.id}-${q.slug}`,
        cat:c, q, list,
        title:`${c.name}${q.title}网名`,
        h1:`${c.name}${q.title}网名大全`,
        seoTitle:`${c.name}${q.title}网名大全_${list.length}个精选 | 取名吧`,
        seoDesc:`${list.length}个${c.name}${q.title}网名，每日更新、一键复制。${c.desc.slice(0,40)}…`,
      });
    }
  }
  return topics;
}

export function topicBySlug(slug){ return buildTopics().find(t=>t.slug===slug); }
export function catById(id){ return CATS.find(c=>c.id===id); }

/* 全部名字（含所属分类），用于名字详情页 */
export function allNames(){
  return CATS.flatMap(c=>c.words.map(w=>({ name:w, cat:c })));
}
export function nameBySlug(slug){
  return allNames().find(n=>n.name===decodeURIComponent(slug));
}

/* 单字分类意象分组：8 组聚合（不再逐字生成详情页），覆盖词库全部 80 个单字 */
export const SINGLE_GROUPS = [
  { id:'shuize',  name:'水泽系', desc:'与水有关的清冷字，流动、干净、见底', chars:['清','澈','汐','澜','沉','溯','渡','汀','沫','泠'] },
  { id:'shanye',  name:'山野系', desc:'旷野与山川，辽阔独立自在', chars:['野','屿','岚','岫','川','陌','隅','南','归','鹿'] },
  { id:'shijian', name:'时序系', desc:'时间与节气，慢与等待的美学', chars:['舟','眠','迟','故','辞','暮','晏','晞','昙','昭'] },
  { id:'caomu',   name:'草木系', desc:'植物与田园，质朴自然生长', chars:['栖','檀','樾','檐','篱','苓','荞','柠','楚','竹'] },
  { id:'yubo',    name:'玉帛系', desc:'美玉文房，温润而有分量', chars:['砚','染','瑾','珩','玦','珂','琳','琅','瑟','筠'] },
  { id:'qingxing',name:'情性系', desc:'情绪与性格，一字见性情', chars:['温','予','拾','稚','曼','默','恬','婉','慕','觅'] },
  { id:'yinlv',   name:'音律系', desc:'声音与韵律，清越悠远', chars:['淙','潆','潇','沛','冽','沁','简','笙','箫','阶'] },
  { id:'guangming',name:'光暗系', desc:'明与暗的对照，光影之间', chars:['灼','黎','疏','遥','澹','凛','熙','曦','晔','桑'] },
];
export function singleGroupOf(ch){
  return SINGLE_GROUPS.find(g=>g.chars.includes(ch));
}
export function isSingle(catId){ return catId==='single'; }
