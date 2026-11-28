// 角色表：立绘文件放在 assets/chars/
// sprites 写法：'文件.png' = 整张立绘；{ face: '文件_face.png', base: 'default' } = 脸部差分
// 剧本里 { show:'cuixuan', sprite:'gentle' } 切换。pronoun 用于「与他/她说话」
const CHARACTERS = {
  stranger: { name: '白衣人', en: '???', title: '', sprites: { default: 'shadow_stranger.png' }, bond: '', info: '', verse: '', hidden: true },
  xiaolu: { gender: 'm', name: '灵台郎 · 陆澄', en: '', title: '', sprites: { default: 'npc_lucheng.png' }, bond: '', info: '', verse: '', hidden: true },
  zhangjian: { gender: 'm', name: '张监', en: '', title: '', sprites: { default: 'npc_zhangjian.png' }, bond: '', info: '', verse: '', hidden: true },
  cheng: { gender: 'm', name: '程内侍', en: '', title: '', sprites: { default: 'npc_chengneishi.png' }, bond: '', info: '', verse: '', hidden: true },
  lufuren: { name: '卢夫人', en: 'Lady Lu', pronoun: '她', title: '范阳卢氏主母', head: { img: 'head_lufuren.png', whorl: [54.9, 45.0] }, sprites: { default: 'npc_lufuren.png' }, bond: '', info: '', verse: '', hidden: true },
  maid: { name: '小婢女', en: '', title: '', sprites: { default: 'shadow_maid.png' }, bond: '', info: '', verse: '', hidden: true },
  hepo: {
    name: '何婆', en: 'He Po', pronoun: '她', title: '师父 · 京城梳头行行首',
    head: { img: 'head_hepo.png', whorl: [50.3, 46.6], scale: 1.24, cyOff: 35 },
    sprites: { default: 'hepo.png' }, bond: 'yuan_hepo',
    info: '六十余岁。年轻时在尚服局做过宫人，四十年前就见过仙人。嘴硬心软，反复叮嘱行规。', verse: '别对那个人动心。',
    chatSamples: ['手稳了再来问东问西。行规记住没有？', '落发不留宅。这五个字，师父说一辈子都不嫌多。'],
  },
  cuixuan: { gender: 'm',
    name: '崔璇', en: 'Cui Xuan', pronoun: '他', title: '司天台少监 · 字子玑',
    // 脸部差分 = 叠在常服上的脸部补丁（tools/face_patch.py 生成），换差分时只淡入脸
    sprites: {
      default: 'cuixuan_changfu_full.png',
      gentle: { face: 'cuixuan_gentle_face.png', base: 'default' },  // 温柔
      cold: { face: 'cuixuan_cold_face.png', base: 'default' },      // 冷
      shock: { face: 'cuixuan_shock_face.png', base: 'default' },    // 失态
      guanfu: 'cuixuan_guanfu.png',                                  // 官服（整张换）
    },
    bond: 'yuan_cuixuan',
    info: '看着二十七八。司天台旧档里，先帝朝就有他的名字。说话慢，常拿星象打比方；不说谎，但从不把话说全。',
    verse: '只写本卦，不写变卦。',
    chatSamples: ['星移斗转，原不过几寸发旋之间的事。你今天想问哪一颗？', '……话只说七分，不是瞒你，是怕你记挂太重。'],
  },
  yinzhao: { gender: 'm',
    name: '殷照', en: 'Yin Zhao', pronoun: '他', title: '七皇子 · 字明远',
    head: { img: 'head_c.png', whorl: [44.2, 45.9], whorl2: [59.6, 56.4] },
    sprites: {
      default: 'yinzhao_xiaofu.png',
      empty: { face: 'yinzhao_empty_face.png', base: 'default' },     // 空（不笑的时候）
      tease: { face: 'yinzhao_tease_face.png', base: 'default' },     // 试探/自嘲
      serious: { face: 'yinzhao_serious_face.png', base: 'default' }, // 认真
      sad: { face: 'yinzhao_sad_face.png', base: 'default' },         // 难过
      houqi: 'yinzhao_houqi.png',                                     // 孝期过后（整张换）
    },
    bond: 'yuan_yinzhao',
    info: '二十岁。自请为生母守孝，年年不除服，不束冠。爱笑，话多，常拿自己不受宠开玩笑；不笑的时候，眼神空得吓人。',
    verse: '嘴上什么都说，真正在意的一件也不说。',
    chatSamples: ['找我说话？稀客啊——先说好，我这头乱发可还没束冠呢。', '宫里风声这么紧，你也敢往我这冷清院子里跑？'],
  },
  lujiuniang: {
    name: '卢九娘', en: 'Lu Jiuniang', pronoun: '她', title: '范阳卢氏嫡女',
    head: { img: 'head_lujiuniang.png', whorl: [43.1, 37.1] },
    sprites: { default: 'lujiuniang.png', donggong: 'lujiuniang_donggong.png' }, bond: 'yuan_lu',
    info: '老主顾，也是朋友。第一章出嫁，入东宫为良娣。', verse: '结不结、怎么结，都在你手里那个同心结上。',
    chatSamples: ['你手轻，坐到镜前听你梳几下，心里反倒安稳些。', '进了东宫，能这样说句体己话的人怕是不多了。'],
  },
  zhengguifei: {
    name: '郑贵妃', en: 'Consort Zheng', pronoun: '她', title: '宠妃 · 三皇子生母',
    head: { img: 'head_zheng.png', whorl: [50.0, 30.0] },
    sprites: { default: 'zhengguifei.png' }, bond: 'yuan_zheng',
    info: '发式密语最主要的使用者。是她把你召进宫的。', verse: '有用就护着，没用了就弃。',
    chatSamples: ['梳头娘子倒是有趣。宫里的规矩，可比外头讲究得多。', '这支步摇怎么戴、偏向哪一寸，自有它的意思。'],
  },
  shensishi: {
    name: '沈司饰', en: 'Shen Sishi', pronoun: '她', title: '尚服局 · 司饰',
    head: { img: 'head_shen.png', whorl: [57.0, 36.8], spin: 'ni' },
    sprites: { default: 'shensishi.png' }, bond: 'yuan_shen',
    info: '三十出头。尚服局司饰，发髻梳得一丝不苟。掌宫人发式规制，眼里揉不得半点僭越。',
    verse: '宫里私藏贵人头发是死罪。',
    chatSamples: ['尚服局的册子记着每支簪的去处，少一寸发丝都逃不过。', '你手轻是你的本事，可在宫里，手轻不代表能活得久。'],
  },
};

// 开局主角设定页（队列 52）的随机名字池 —— Cowork 11/27 深夜
const PLAYER_NAMES = ['青禾', '蘅', '知微', '素商', '晚棠', '阿弦', '疏影', '采蘩', '小满', '照水'];
