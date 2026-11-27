// 剧本格式（给 Antigravity / 写手看）：
// { bg: '文件名或null', verse: '背景竖排碎句' }       换场景
// { show: 'cuixuan', sprite: 'default', pos: 'right' }  立绘登场 / 换差分；pos: left|center|right
// { hide: 'cuixuan' }
// { say: 'cuixuan', text: '……' }                         台词；say 省略 = 旁白
// { set: { fengsheng: +5, qingsi: -3, yuan_cuixuan: +10 } } 数值变化
// { choice: [ { text: '…', set: {...}, goto: 'label' } ] }
// { label: 'xxx' } / { goto: 'xxx' } / { if: 'yuan_cuixuan>=10', goto: 'xxx' }
// { ending: '复' }                                        点亮星盘上的结局
const SCRIPT = {
  chapter: '序章 · 廊下',
  lines: [
    { bg: null, verse: '一缕青丝　一宿星' },
    { text: '上元已过，宫里的灯还没撤干净。' },
    { text: '你抱着梳匣从尚服局出来，长廊尽头，有人在等。' },
    { show: 'cuixuan', sprite: 'default', pos: 'right' },
    { say: 'cuixuan', text: '你也听见了？' },
    { say: 'cuixuan', text: '方才廊下，有人在梳头。' },
    { set: { fengsheng: 5 } },
    { choice: [
      { text: '循声去看', set: { fengsheng: 10, yuan_cuixuan: 5 }, goto: 'follow' },
      { text: '问他听见了什么', set: { yuan_cuixuan: 10 }, goto: 'ask' },
      { text: '留在原地', set: { qingsi: 0 }, goto: 'stay' },
    ] },

    { label: 'follow' },
    { text: '你提着灯往前走了几步。廊柱后面空无一人，只地上落着一截断发。' },
    { say: 'cuixuan', text: '别捡。' },
    { say: 'cuixuan', text: '……落发不吉。尤其是在宫里。' },
    { goto: 'meet' },

    { label: 'ask' },
    { say: 'cuixuan', text: '梳齿过发的声音。一下，一下，很慢。' },
    { say: 'cuixuan', text: '像有人在数什么。' },
    { text: '他说这话的时候，目光落在你头顶上方一点的地方，像在看星。' },
    { goto: 'meet' },

    { label: 'stay' },
    { text: '你没有动。梳头声停了。' },
    { say: 'cuixuan', text: '谨慎是好事。' },
    { set: { qingsi: -2 } },
    { goto: 'meet' },

    { label: 'meet' },
    { hide: 'cuixuan' },
    { text: '身后忽然有人笑了一声。' },
    { show: 'yinzhao', sprite: 'default', pos: 'left' },
    { say: 'yinzhao', text: '大半夜的，司天台的人也来廊下听鬼梳头？' },
    { say: 'yinzhao', text: '——你是新来的梳头娘吧。正好，我这头发，没人管很久了。' },
    { set: { yuan_yinzhao: 5, fengsheng: 5 } },
    { if: 'yuan_cuixuan>=10', goto: 'end_a' },
    { text: '你低头行礼。等再抬起头，长廊里只剩他一个人。' },
    { ending: '复' },
    { text: '（试玩到此结束。星盘上点亮了一颗星。）' },
    { goto: 'fin' },
    { label: 'end_a' },
    { show: 'cuixuan', sprite: 'default', pos: 'right' },
    { say: 'cuixuan', text: '殿下。' },
    { text: '两个人隔着你对视了一眼。谁也没有先开口。' },
    { ending: '恒' },
    { text: '（试玩到此结束。星盘上点亮了一颗星。）' },
    { label: 'fin' },
    { end: true },
  ],
};
