// 玩法：起卦（六爻）、梳头（观发 → 通发 → [读旋] → 盘髻 → 收发）与结发
// 每个玩法返回 Promise，结束时把结果交回剧情引擎
const Mini = (() => {
  const E = Decor.el;
  // 各头顶图 64×36 内缩不透明像素掩码（离线 file:// 安全，确保打结点与星位严格落于发丝轮廓内）
  const HEAD_MASKS = {
    'head_zheng.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000000000000','00000007e0000000','0000001ff8000000','0000003ffc000000','0000007ffe000000','000000ffff000000','000007ffffc00000','000007ffffe00000','000003ffffe00000','000001fffff00000','000003fffff80000','000007fffffe0000','00001ffffffc0000','00003ffffffe0000','00001ffffffe0000','00001ffffffe0000','00000ffffffe0000','00000fffffff0000','00001fffffffc900','00003ffffffcc000','0000fffffff80000','0007fffffffc0000','003fff7fffbc0000','00ffee3fff180000','01c0047fff080000','0300007f7e040000','000000fe36020000','000001fc22030000','000003fc22018000','000007f842018000','000007f84601c000','0000000000000000'],
    'head_hepo.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000c04000000','0000000c06000000','0000001e0c000000','0000001e08000000','0000000e00000000','0000008f40000000','000031c7e0880000','000031eff0080000','000073fffd9c0000','0003e1ffff8e4000','000240ffff0c4000','0000207fff9c2000','000060fffffc6000','0001c1fffff84000','0010e8fffffc2000','0019fdffffde7800','0001feffff8e1800','0000fc7fffc40000','0000787ffeee1000','000018d7fc786000','000c0d03ec70e000','001c0e01c670f000','00181e008221f800','00000c408210f000','000100400319e000','000008c0030f8000','00000000579f0000','000000000fff0000','000020000a7e0000','0000000000380000','0000000000000000','0000000000000000'],
    'head_lujiuniang.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000000000000','00000007c0000000','0000000ff0000000','0000001ff8000000','0000003ffc000000','0000003ffc000000','0000007ffe000000','0000007ff6000000','0000007fe2000000','0000007fe2000000','0000007ff6000000','0000007ffe000000','0000007ffe000000','0000007ffe000000','0000007ffe000000','0000007ffc000000','0000007ffe000000','0000007ffe000000','0000007ffe000000','0000007ffe000000','0000003ffc000000','0000003ffc000000','0000001ffc000000','0000000ff8000000','0000000ff0000000','00000003d0000000','0000000180000000','0000000180000000','0000000100000000','0000000000000000','0000000000000000','0000000000000000'],
    'head_shen.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000000000000','00000007e0000000','00000008f0000000','0000001018000000','000000080c000000','0000000f0c000000','0000001f86000000','0000000f86000000','00000007ce000000','00000003df000000','000000078f000000','0000012f9f000000','0000011f0f000000','000001921f800000','000003803fc00000','000007d07fe00000','00000ffefff00000','00001ffffff80000','00000ffffff80000','00000dfffff80000','000008fffff00000','000008fffff00000','00000dfffbf00000','000007fff1b00000','000003fff1000000','000003bfe8000000','0000000fc0000000','00000007c0000000','0000000300000000','0000000000000000','0000000000000000','0000000000000000'],
    'head_lufuren.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000000000000','00000007c0000000','0000000ff0000000','0000001ffc000000','0000007ffe000000','000001ffff800000','000f8fffffe00000','003ffffffff80000','007ffffffff00000','007ffffffff80000','007ffff3fffc7800','007fffe1fffffe00','00ffffe1fffffc00','01fffff3fffffc00','007ffffffffffe00','003ffffffffffe00','003ffffffffffe00','003fffffffffff00','007fffffffffff80','00ffffffffffff00','01fffffffffffd80','03fffffffffff880','03fffffffffff8c0','03fffffe7ffff820','041feffc3ffff800','000fc7fc3fbffc00','000f07e01f1ffe00','00000e0005870e00','0000000000000000','0000000000000000','0000000000000000','0000000000000000'],
    'head_c.png': ['0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000000000000','0000000ff0000000','0000003ffc000000','000000ffff000000','000003ffffe01000','000007fffff8c000','00000ffffffc0000','00001ffffff80000','00003ffffff00000','00003ffffff00000','00007ffffff80000','0001ffffeffc0000','03ffffffc7ff8780','07ffffffeffffff0','01fffffffffffff0','00ffffbfffffff08','007fff1ffffffc00','003fffbffffff800','007ffffffffff000','003fffffffffe000','000fffffffffc000','0007ffffffffe000','0003fffffffff400','0003ffffffff8000','0001ffffffff0000','00007ffefffe0000','00001ffc3ff00000','000007f00f800000','0000008000000000','0000000000000000','0000000000000000','0000000000000000'],
  };
  let root, hudWasHidden = false;
  function open(cls) {
    root = document.getElementById('minigame');
    const hud = document.getElementById('hud');
    if (hud && root.classList.contains('hidden')) hudWasHidden = hud.classList.contains('hidden');
    if (hud) hud.classList.add('hidden');
    root.innerHTML = ''; root.className = 'mini ' + cls; root.classList.remove('hidden');
    return root;
  }
  function close() {
    root.classList.add('hidden'); root.innerHTML = ''; root.className = 'mini hidden';
    const hud = document.getElementById('hud');
    if (hud && !hudWasHidden && typeof Engine !== 'undefined' && Engine.state()) hud.classList.remove('hidden');
  }
  function slip(html, stageTitle = '') { // 右侧去框文字区：左 2px 酒红竖线 + 阶段竖排大字
    let s = root.querySelector('.mini-slip');
    if (!s) { s = document.createElement('div'); s.className = 'mini-slip'; root.appendChild(s); }
    s.innerHTML = `${stageTitle ? `<div class="slip-stage">${stageTitle}</div>` : ''}<div class="slip-content">${html}</div>`;
    return s;
  }
  function btn(text, fn, cls = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mini-btn paper-tag ' + cls;
    b.innerHTML = `<img class="tag-hover-star" src="assets/ui/parts/star_red.png" alt=""><span class="paper-tag-bg" aria-hidden="true"></span><span class="paper-tag-txt">${text}</span>`;
    b.onclick = e => { e.stopPropagation(); fn(); };
    return b;
  }

  // ───────── 起卦 ─────────
  // opt.fixed: 预定的六爻和（6/7/8/9 ×6），用于剧情定卦
  function divine(opt = {}) {
    return new Promise(done => {
      const el = open('divine');
      el.insertAdjacentHTML('beforeend',
        `<div class="scr-bg profile-band divine-band" style="background-image:url(assets/bg/observatory_night.jpg)"></div>
         <div class="divine-veil" aria-hidden="true"></div>
         <h2 class="split-h2">起<b>卦</b></h2><div class="script-title">Divination</div>
         <div class="plate"><div class="coins"></div></div><div class="throw-sum"></div>
         <div class="gua-slip">
           <div class="gua-scroll-inner">
             <div class="gua-hint">六爻自下而上</div>
             <div class="gua-lines">${'<div class="yao-slot"></div>'.repeat(6)}</div>
             <div class="gua-name"></div>
           </div>
           <img class="gua-seal" src="assets/ui/parts/seal.png" alt="">
         </div>`);
      const svg = E('svg', { viewBox: '0 0 1920 1080', class: 'full divine-svg' });
      el.insertBefore(svg, el.querySelector('.plate'));
      Decor.star(svg, 555, 505, 300, 'star4', 'rgba(155,27,48,.12)');
      Decor.star(svg, 315, 225, 16, 'star4', 'var(--ink)');
      Decor.star(svg, 885, 210, 20, 'star4', '#9b1b30');
      E('ellipse', { cx: 745, cy: 505, rx: 635, ry: 265, transform: 'rotate(-9 745 505)', class: 'orbit wine-line' }, svg);
      E('ellipse', { cx: 880, cy: 525, rx: 980, ry: 390, transform: 'rotate(11 880 525)', class: 'orbit dashed' }, svg);
      E('circle', { cx: 295, cy: 405, r: 6, class: 'dot' }, svg);
      E('circle', { cx: 1295, cy: 360, r: 5, class: 'dot' }, svg);
      Decor.hexBand(svg, 965, 62, 288);
      slip('三枚开元通宝，掷六次。<br>有字一面记二，背面记三。<br>三枚相加：<b>六</b>老阴、<b>七</b>少阳、<b>八</b>少阴、<b>九</b>老阳。<br>六与九是<b>动爻</b>，会变。<br>爻从下往上排。', '掷钱');
      const coins = el.querySelector('.coins'), linesEl = el.querySelector('.gua-lines'), sumEl = el.querySelector('.throw-sum');
      for (let i = 0; i < 3; i++) coins.insertAdjacentHTML('beforeend', '<div class="coin"><span class="coin-l">開</span><span class="coin-r">元</span></div>');
      const sums = [];
      const b = btn('掷钱', toss); el.appendChild(b);
      function toss() {
        if (sums.length >= 6) return;
        b.disabled = true;
        let faces;
        if (opt.fixed) { const s = opt.fixed[sums.length]; faces = { 6: [2, 2, 2], 7: [2, 2, 3], 8: [2, 3, 3], 9: [3, 3, 3] }[s].sort(() => Math.random() - .5); }
        else faces = [0, 0, 0].map(() => Math.random() < .5 ? 2 : 3);
        [...coins.children].forEach((c, i) => {
          c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip');
          setTimeout(() => { c.classList.toggle('back', faces[i] === 3); }, 350);
        });
        setTimeout(() => {
          const s = faces.reduce((a, c) => a + c, 0); sums.push(s);
          const name = { 6: '老阴 · 动', 7: '少阳', 8: '少阴', 9: '老阳 · 动' }[s];
          sumEl.textContent = `第${'一二三四五六'[sums.length - 1]}爻　${s}　${name}`;
          const yang = s % 2 === 1, moving = s === 6 || s === 9;
          const slots = linesEl.querySelectorAll('.yao-slot');
          if (slots.length) {
            const target = slots[slots.length - 1];
            target.outerHTML = `<div class="yao ${yang ? 'yang' : 'yin'} ${moving ? 'moving' : ''}"><i></i><i></i></div>`;
          } else {
            linesEl.insertAdjacentHTML('afterbegin', `<div class="yao ${yang ? 'yang' : 'yin'} ${moving ? 'moving' : ''}"><i></i><i></i></div>`);
          }
          b.disabled = false;
          if (sums.length === 6) finish();
        }, 700);
      }
      function finish() {
        b.remove();
        const ben = sums.map(s => s % 2), bian = sums.map(s => s === 6 ? 1 : s === 9 ? 0 : s % 2);
        const h1 = hexOf(ben), h2 = hexOf(bian), moving = sums.some(s => s === 6 || s === 9);
        const guaText = (typeof GUA_TEXT !== 'undefined' && GUA_TEXT[h1.name]) || '（卦辞待补）';
        el.querySelector('.gua-name').innerHTML =
          `<div class="gua-main-row"><span>本卦</span><b>${h1.name}</b></div>` +
          `<small>${h1.upper}上 ${h1.lower}下</small>` +
          (moving ? `<div class="gua-bian-row"><span>变卦</span><b class="faint">${h2.name}</b></div>` : '');
        const innerDesc = (typeof TRIGRAM_VIRTUE !== 'undefined' && TRIGRAM_VIRTUE[h1.lower]) || TRIGRAM_INFO[h1.lower];
        slip(`<b>本卦 ${h1.name}</b>：${guaText}<br><br><b>外卦 ${h1.upper}</b>：今天的机缘在哪里<br>${TRIGRAM_INFO[h1.upper]}<br><br><b>内卦 ${h1.lower}</b>：今天你的状态<br>${innerDesc}<br><br>把卦抄在卦笺上，托人送去司天台。`, '卦象');
        el.appendChild(btn('抄下这一卦', () => { close(); done({ gua: h1.name, upper: h1.upper, lower: h1.lower, bian: h2.name }); }));
      }
    });
  }

  function makeStageBar(el, stages, names) {
    const bar = el.querySelector('.stage-bar');
    const barW = Math.max(280, stages.length * 92);
    bar.innerHTML = `<svg class="stage-orbit-svg" viewBox="0 0 ${barW} 56" preserveAspectRatio="none"><path d="M22,22 Q${Math.round(barW / 2)},6 ${barW - 22},22" class="stage-orbit-path"/></svg>`;
    stages.forEach((s, i) => {
      const node = document.createElement('div');
      node.className = 'stage-node';
      node.dataset.s = s;
      const arcOff = Math.round(Math.sin((i / Math.max(1, stages.length - 1)) * Math.PI) * -7);
      node.style.marginTop = arcOff + 'px';
      node.innerHTML = `<svg class="stage-star" viewBox="-54 -54 108 108"><path d="${Decor.STAR}"/></svg><span class="stage-lbl">${names[s]}</span>`;
      bar.appendChild(node);
    });
    return s => {
      const idx = stages.indexOf(s);
      bar.querySelectorAll('.stage-node').forEach((x, i) => {
        x.classList.toggle('on', i === idx);
        x.classList.toggle('done', i < idx);
        x.classList.toggle('todo', i > idx);
      });
    };
  }

  // ───────── 梳头 ─────────
  // opt: { who, stages: ['look','comb','read','style','collect'], allowHide, allowReturn, watched,
  //        star: '翼宿', secondStar: '紫微', spin: 'shun'|'ni'（顺旋/逆旋）, starNote, qingsiCost: 2, missCost: 3, styles: [...] }
  function comb(opt) {
    return new Promise(done => {
      const result = { broken: 0, fallen: 0, looked: 0, style: null, styleOk: false, collect: null, star: null, secondStar: null, qingsi: 0, fengsheng: 0, pulls: 0, misses: 0 };
      const el = open('comb');
      el.insertAdjacentHTML('beforeend', `<div class="scr-bg light-band" style="background-image:url(assets/bg/corridor_rain.jpg)"></div>
        <h2>梳头</h2><div class="script-title">${opt.who || ''}</div><div class="stage-bar"></div>`);
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 1920 1080'); svg.setAttribute('class', 'full head-svg'); el.appendChild(svg);
      const stages = opt.stages || ['look', 'comb', 'style', 'collect'];
      const names = { look: '观发', comb: '通发', read: '读旋', style: '盘髻', collect: '收发' };
      const mark = makeStageBar(el, stages, names);
      const isFirstComb = !(typeof Engine !== 'undefined' && Engine.state()?.vars?.comb_tutorial_done);
      const opTip = (txt, firstExtra = '') => {
        const clean = (txt || '').replace(/^【操作】\s*/, '');
        return `<div class="op-tip"><img class="op-star" src="assets/ui/parts/star_red.png" alt=""><div class="op-txt">${clean}${isFirstComb && firstExtra ? `<span>${firstExtra}</span>` : ''}</div></div>`;
      };
      const dirOfAngle = a => {
        const deg = ((a * 180 / Math.PI) % 360 + 360) % 360;
        const idx = Math.round(deg / 45) % 8;
        return ['右侧', '右后侧', '后脑', '左后侧', '左侧', '左前额', '前额', '右前额'][idx];
      };
      const BUN_MAP = [
        [/双环|望仙/, 'bun_shuanghuan.png', '双环高耸，娇俏灵动，适合未嫁少女家常'],
        [/惊鹄/, 'bun_jinghu.png', '斜飞如惊鹄，旧时风靡，如今宫廷渐不兴'],
        [/高髻|峨髻|垂练/, 'bun_gaoji.png', '端庄稳重，托得起花冠金钗与命妇体面'],
      ];
      const bunMeta = name => {
        const hit = BUN_MAP.find(([re]) => re.test(name || ''));
        return hit ? { img: hit[1], desc: hit[2] } : { img: 'bun_gaoji.png', desc: '端庄正髻，稳重得体' };
      };
      const inferChar = w => !w ? 'lujiuniang' : w.includes('崔') ? 'cuixuan' : w.includes('殷') ? 'yinzhao' : w.includes('郑') ? 'zhengguifei' : w.includes('沈') ? 'shensishi' : w.includes('卢夫人') ? 'lufuren' : w.includes('何') ? 'hepo' : 'lujiuniang';
      const cId = opt.charId || inferChar(opt.who);
      const headKey = (opt.who && opt.who.includes('卢夫人')) ? 'lufuren' : cId;
      const headCfg = opt.head || (typeof CHARACTERS !== 'undefined' && CHARACTERS[headKey]?.head) || { img: 'head_lujiuniang.png', whorl: [43.1, 37.1] };
      const [wx, wy] = headCfg.whorl || [50, 48];

      // ── 头顶俯视：按人物 head 配置居中对齐发旋 (whorl%)；郑贵妃/何婆底边由底部实底卦爻带遮盖防露直边 ──
      const cx = 825, cy = 515 + (headCfg.cyOff || 0), R = 310;
      const scale = headCfg.scale || 1;
      const imgW = Math.round(1220 * scale), imgH = Math.round(imgW * 768 / 1376);
      const imgX = Math.round(cx - imgW * wx / 100), imgY = Math.round(cy - imgH * wy / 100);
      const w2 = headCfg.whorl2 ? { x: Math.round(imgX + imgW * headCfg.whorl2[0] / 100), y: Math.round(imgY + imgH * headCfg.whorl2[1] / 100) } : null;
      const spinDir = opt.spin || headCfg.spin || 'shun';
      const dir = spinDir === 'ni' ? -1 : 1;
      const K = 1.5, Q = 0.85;
      const polar = p => { const dx = p.x - cx, dy = p.y - cy; return { r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) }; };
      function flowCos(p, mx, my) {
        const dx = p.x - cx, dy = p.y - cy, r = Math.hypot(dx, dy); if (r < 24) return 0;
        const ux = dx / r, uy = dy / r, k = dir * K * Q * Math.pow(r / R, Q);
        const fx = ux - k * uy, fy = uy + k * ux, fl = Math.hypot(fx, fy);
        return (mx * fx + my * fy) / (fl * (Math.hypot(mx, my) || 1));
      }
      // 底层细星轨装饰 + 俯视头发图 + 发旋星标（双旋加第二旋星标） + 实底不透底垫与底部卦爻带
      [130, 225, 310].forEach((r, k) => E('circle', { cx, cy, r, class: k === 1 ? 'orbit comb-orbit-inner' : 'orbit comb-orbit' }, svg));
      E('ellipse', { cx, cy, rx: 390, ry: 210, transform: `rotate(-18 ${cx} ${cy})`, class: 'orbit comb-orbit' }, svg);
      E('image', { href: 'assets/ui/heads/' + headCfg.img, x: imgX, y: imgY, width: imgW, height: imgH, class: 'head-img' }, svg);
      const whorlG = E('g', { class: 'whorl-mark' }, svg);
      Decor.star(whorlG, cx, cy, 13);
      if (w2) {
        E('circle', { cx: w2.x, cy: w2.y, r: 88, class: 'orbit comb-orbit' }, whorlG);
        Decor.star(whorlG, w2.x, w2.y, 11);
      }
      E('rect', { x: 288, y: 965, width: 1344, height: 62, fill: '#f3f1ee' }, svg);
      Decor.hexBand(svg, 965, 62, 288);

      const headMask = HEAD_MASKS[headCfg.img] || null;
      const inHair = (px, py) => {
        if (!headMask) return true;
        const u = (px - imgX) / imgW, v = (py - imgY) / imgH;
        if (u <= 0 || u >= 1 || v <= 0 || v >= 1) return false;
        const gx = Math.min(63, Math.max(0, Math.floor(u * 64)));
        const gy = Math.min(35, Math.max(0, Math.floor(v * 36)));
        const row = headMask[gy];
        if (!row) return false;
        const word = parseInt(gx < 32 ? row.slice(8, 16) : row.slice(0, 8), 16);
        return ((word >>> (gx & 31)) & 1) === 1;
      };

      const SECT = 8, combed = new Array(SECT).fill(0), knots = [];
      const secOf = p => { const { r, a } = polar(p); const a0 = a - dir * K * Math.pow(Math.min(r, R) / R, Q); return Math.floor(((a0 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * SECT); };
      function smoothAt() {}
      function roughAt() {}
      // 打结处（按人物和梳头次数确定性随机生成 2–4 个，避开发旋 64px 且严格落于不透明发丝内）
      const knotG = E('g', {}, svg);
      const vars = typeof Engine !== 'undefined' ? Engine.state()?.vars : null;
      const combIdx = vars ? (vars['comb_n_' + cId] = (vars['comb_n_' + cId] || 0) + 1) : 1;
      const seedStr = `${headKey}|${opt.who || ''}|${combIdx}`;
      let h = 2166136261;
      for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
      const rnd = () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const validKnot = (tx, ty) => Math.hypot(tx - cx, ty - cy) >= 64 && (!w2 || Math.hypot(tx - w2.x, ty - w2.y) >= 64) && knots.every(pt => Math.hypot(tx - pt.x, ty - pt.y) >= 92) && ty < 935 && inHair(tx, ty);
      const maskCells = [];
      if (headMask) {
        for (let gy = 0; gy < 36; gy++) {
          const row = headMask[gy], lo = parseInt(row.slice(8, 16), 16), hi = parseInt(row.slice(0, 8), 16);
          for (let gx = 0; gx < 64; gx++) {
            if (((gx < 32 ? (lo >>> gx) : (hi >>> (gx - 32))) & 1) === 1) {
              maskCells.push([Math.round(imgX + (gx + 0.5) / 64 * imgW), Math.round(imgY + (gy + 0.5) / 36 * imgH)]);
            }
          }
        }
      }
      const knotCount = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < knotCount; k++) {
        let x = null, y = null;
        for (let tries = 0; tries < 90; tries++) {
          const a = (k / knotCount + (rnd() - 0.5) * 0.45) * Math.PI * 2 + rnd() * 0.6;
          const r = R * (0.28 + rnd() * 0.64);
          const tx = Math.round(cx + r * Math.cos(a)), ty = Math.round(cy + r * Math.sin(a));
          if (validKnot(tx, ty)) { x = tx; y = ty; break; }
        }
        if (x == null && maskCells.length) {
          const cands = maskCells.filter(([tx, ty]) => validKnot(tx, ty));
          if (cands.length) { const pick = cands[Math.floor(rnd() * cands.length)]; x = pick[0]; y = pick[1]; }
        }
        if (x == null) { x = cx; y = cy + 96; }
        const g = E('g', { class: 'knot hidden-knot' }, knotG);
        E('circle', { cx: x, cy: y, r: 26, class: 'knot-ring' }, g);
        E('path', { d: `M${x - 12},${y} q12,-14 24,0 q-12,14 -24,0`, class: 'knot-mark' }, g);
        knots.push({ g, x, y, sec: secOf({ x, y }), seen: false });
      }
      const fallenG = E('g', {}, svg);
      const trail = E('polyline', { class: 'comb-trail', points: '' }, svg);
      const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const next = () => { const i = stages.indexOf(cur) + 1; if (i < stages.length) run(stages[i]); else { close(); done(result); } };
      const shake = () => { root.classList.add('shake'); setTimeout(() => root.classList.remove('shake'), 250); };
      const dropHair = (p, big) => E('path', { d: `M${p.x},${p.y} q${20 + Math.random() * 30},${-10 + Math.random() * 20} ${(big ? 50 : 40) + Math.random() * 30},${Math.random() * 30}`, class: 'fallen' }, fallenG);
      const STAGE_TIPS = {
        look: { t: '观发', b: `先别动梳子——在发间<b>慢慢移动指针</b>，找出藏在里面的 <b>${knots.length} 处打结</b>。<br>找到之后，通发时经过那里要放慢手势，才不会扯断青丝。` },
        comb: { t: '通发', b: '按住鼠标左键，<b>顺着发旋往外</b>拖动，把每一缕头发梳通。<br>经过红圈打结处一定要<b>慢</b>；梳得太急会扯断头发。' },
        read: { t: '读旋', b: '按住左键<b>顺着发旋</b>慢拖过星位点亮；太快则星光一闪就灭，逆着发旋会扯疼主家。<br>星位全亮后，对照手札认出星宿。' },
        style: { t: '盘髻', b: '细看右侧主家要求，选出<b>最合时宜与身份</b>的发式。' },
        collect: { t: '落发去哪了', b: '按行规<b>落发不留宅</b>，收发时你有三种做法：<br><b>当众烧掉</b>——守行规，风声下降，声名上升。<br><b>封好交还主家</b>——主家会更信任你。<br><b>悄悄收进发囊</b>——你会得到这缕头发，但风声上涨。头发以后有用，也可能害你。' },
      };
      let cur;
      const run = s => {
        cur = s; mark(s);
        if (s === 'collect' && typeof Engine !== 'undefined' && Engine.state()?.tipsShown) {
          Engine.state().tipsShown['落发去哪了'] = true;
        }
        const startStage = () => ({ look, comb: doComb, read, style, collect })[s]();
        if (typeof Engine !== 'undefined' && Engine.showTip) Engine.showTip(STAGE_TIPS[s], startStage, 'comb_stage_' + s);
        else startStage();
      };

      // 通用拖梳子：回调拿到每一小段 {p, last, dist, speed, cos}
      function dragComb(onSeg) {
        svg.classList.add('combing');
        let down = false, last = null, lastT = 0, pts = [];
        const onDown = e => { down = true; last = toSvg(e); lastT = performance.now(); pts = [last]; trail.classList.remove('fade'); };
        const onUp = () => { if (down) trail.classList.add('fade'); down = false; };
        const onMove = e => {
          const p = toSvg(e);
          if (!down) { onSeg && onSeg.hover && onSeg.hover(p); return; }
          const now = performance.now(), dist = Math.hypot(p.x - last.x, p.y - last.y);
          if (dist < 2) return;
          const speed = dist / Math.max(1, now - lastT), cos = flowCos({ x: (p.x + last.x) / 2, y: (p.y + last.y) / 2 }, p.x - last.x, p.y - last.y);
          pts.push(p); if (pts.length > 14) pts.shift();
          trail.setAttribute('points', pts.map(q => q.x.toFixed(0) + ',' + q.y.toFixed(0)).join(' '));
          onSeg({ p, last, dist, speed, cos });
          last = p; lastT = now;
        };
        svg.addEventListener('mousedown', onDown); addEventListener('mouseup', onUp); svg.addEventListener('mousemove', onMove);
        return () => { svg.removeEventListener('mousedown', onDown); removeEventListener('mouseup', onUp); svg.removeEventListener('mousemove', onMove); svg.classList.remove('combing'); trail.setAttribute('points', ''); };
      }

      function look() {
        slip(`${opTip(`移动鼠标在发间细看，找出 ${knots.length} 处打结`, '初次体验：先探清打结位置，通发时经过那里要放慢速度以免扯断。')}先别动梳子。把手放在头上，慢慢看。<br>发里有 ${knots.length} 处打结，找到它们，通发时才不会扯断。<br><br>已找到 <b class="cnt">0</b> / ${knots.length}<div class="comb-hint"></div>`, '观发');
        knots.forEach(k => k.g.classList.add('hidden-knot'));
        let lastFoundT = performance.now();
        const hintRingG = E('g', { class: 'knot-hints' }, svg);
        const cleanup = () => {
          svg.removeEventListener('mousemove', onMove);
          clearInterval(idleT);
          hintRingG.remove();
          root.querySelector('.skip-btn')?.remove();
        };
        const idleT = setInterval(() => {
          if (performance.now() - lastFoundT < 6000) return;
          const miss = knots.find(k => !k.seen);
          if (!miss) return;
          lastFoundT = performance.now();
          hintRingG.innerHTML = '';
          E('circle', { cx: miss.x, cy: miss.y, r: 46, class: 'knot-pulse' }, hintRingG);
          const dirName = dirOfAngle(Math.atan2(miss.y - cy, miss.x - cx));
          const hEl = root.querySelector('.comb-hint');
          if (hEl) hEl.textContent = `提示：留意${dirName}一处发结`;
        }, 800);
        const onMove = e => {
          const p = toSvg(e);
          knots.forEach(k => {
            if (!k.seen && Math.hypot(p.x - k.x, p.y - k.y) < 62) {
              k.seen = true; lastFoundT = performance.now(); hintRingG.innerHTML = '';
              k.g.classList.remove('hidden-knot'); result.looked++;
              root.querySelector('.cnt').textContent = result.looked;
              if (typeof Sfx !== 'undefined') Sfx.play('click');
              const hEl = root.querySelector('.comb-hint'); if (hEl) hEl.textContent = '';
              if (result.looked === knots.length) { cleanup(); setTimeout(next, 650); }
            }
          });
        };
        svg.addEventListener('mousemove', onMove);
        root.appendChild(btn('看够了', () => { cleanup(); next(); }, 'skip-btn'));
      }

      function doComb() {
        slip(`${opTip('按住鼠标左键，顺着发旋由内向外拖动', '初次体验：跟着发丝弯向往外梳，经过红圈打结处要放慢速度。')}按住鼠标，<b>顺着发旋</b>往外梳——看发丝往哪边拐，就跟着拐。<br>打结的地方要<b>慢</b>，梳太快会扯断头发。<br><div class="meter-row"><span>通发进度</span><b class="pct">0%</b></div><div class="meter"><i></i></div><span class="cnt2">断发 0</span><div class="comb-hint"></div>`, '通发');
        const sectorHintG = E('g', { class: 'sector-hints' }, svg);
        let lastMoveT = performance.now(), curPct = 0, finished = false;
        const clearCombHint = () => {
          sectorHintG.innerHTML = '';
          const hEl = root.querySelector('.comb-hint');
          if (hEl) hEl.textContent = '';
        };
        const drawSectorHint = () => {
          if (finished || curPct >= 99) { clearCombHint(); return; }
          sectorHintG.innerHTML = '';
          const remain = combed.map((v, idx) => ({ idx, v: Math.min(100, v) })).filter(x => x.v < 95).sort((a, b) => a.v - b.v);
          const hEl = root.querySelector('.comb-hint');
          if (!remain.length) { if (hEl) hEl.textContent = ''; return; }
          const pick = remain[0];
          const a0 = pick.idx / SECT * Math.PI * 2 + dir * K * Math.pow(0.65, Q);
          const a1 = (pick.idx + 1) / SECT * Math.PI * 2 + dir * K * Math.pow(0.65, Q);
          const rIn = R * 0.25, rOut = R * 0.96;
          const x1 = cx + rIn * Math.cos(a0), y1 = cy + rIn * Math.sin(a0);
          const x2 = cx + rOut * Math.cos(a0), y2 = cy + rOut * Math.sin(a0);
          const x3 = cx + rOut * Math.cos(a1), y3 = cy + rOut * Math.sin(a1);
          const x4 = cx + rIn * Math.cos(a1), y4 = cy + rIn * Math.sin(a1);
          E('path', { d: `M${x1},${y1} L${x2},${y2} A${rOut},${rOut} 0 0 1 ${x3},${y3} L${x4},${y4} A${rIn},${rIn} 0 0 0 ${x1},${y1} Z`, class: 'sector-hint-arc' }, sectorHintG);
          if (hEl) hEl.textContent = `${dirOfAngle((a0 + a1) / 2)}还有一处未梳开`;
        };
        const meter = () => {
          curPct = combed.reduce((a, c) => a + Math.min(100, c), 0) / SECT;
          const dispPct = Math.min(100, Math.round(curPct));
          const barI = root.querySelector('.meter i'), pctEl = root.querySelector('.pct');
          if (barI) barI.style.width = curPct.toFixed(1) + '%';
          if (pctEl) pctEl.textContent = dispPct + '%';
          if (curPct >= 99 || dispPct >= 100) clearCombHint();
          else if (curPct >= 85) drawSectorHint();
          return curPct;
        };
        const idleT = setInterval(() => {
          if (!finished && curPct < 99 && (curPct >= 85 || performance.now() - lastMoveT >= 4000)) drawSectorHint();
        }, 900);
        const stop = dragComb(({ p, last, dist, speed, cos }) => {
          if (finished) return;
          lastMoveT = performance.now();
          const r = polar(p).r, rLast = polar(last).r;
          if (r > R + 20 || r <= rLast) return; // 只有往外梳才算
          const sec = secOf(p);
          const knot = knots.find(k => k.sec === sec && Math.hypot(p.x - k.x, p.y - k.y) < 50);
          if (knot && combed[sec] < 60 && speed > (knot.seen ? 1.6 : 0.6) && Math.random() < .25) { // 扯断
            result.broken++; result.fallen++; dropHair(p, true);
            root.querySelector('.cnt2').textContent = '断发 ' + result.broken; shake();
          } else {
            const align = cos > .72 ? 1 : cos > .3 ? .45 : .1;
            combed[sec] += dist * (knot ? .15 : .32) * align;
            if (Math.random() < .03) { result.fallen++; dropHair(p); }
            if (align > .4) smoothAt(p, .95);
            if (knot && combed[sec] > 60) knot.g.classList.add('undone');
          }
          if (meter() >= 99) {
            finished = true;
            clearInterval(idleT); clearCombHint(); sectorHintG.remove(); stop();
            const pctEl = root.querySelector('.pct'); if (pctEl) pctEl.textContent = '100%';
            setTimeout(next, 500);
          }
        });
      }

      // ── 读旋（核心玩法）：顺着发旋梳，梳过星位就点亮；星位全亮后连成星形，对照手札认出是哪一宿 ──
      function read() {
        root.querySelector('.skip-btn')?.remove();
        knotG.style.display = 'none';
        root.classList.add('reading');
        const info = XINGXIU.get(opt.star) || XINGXIU.get('翼宿');
        const qCost = opt.qingsiCost ?? 2, mCost = opt.missCost ?? 3, pullFeng = (opt.watched ? 2 : 1);
        const spinName = dir > 0 ? '顺旋' : '逆旋';
        const ch = (typeof CHARACTERS !== 'undefined' && CHARACTERS[headKey]) || null;
        const pro = (opt.gender === 'm' || ch?.gender === 'm') ? '他' : '她';
        const portrait = ch?.sprites?.default || 'lujiuniang.png';
        // 各立绘眼线高度（1400 画布，按 tools/normalize_sprites.py 的目标值），眸光格据此对准眼睛
        const EYE = { 'cuixuan_changfu_full.png': 22.7, 'cuixuan_guanfu.png': 22.7, 'yinzhao_xiaofu.png': 26.4, 'yinzhao_houqi.png': 26.4, 'shensishi.png': 35.2, 'zhengguifei.png': 37.4, 'lujiuniang.png': 41.1, 'lujiuniang_donggong.png': 41.1, 'hepo.png': 48.5 };
        const eyeY = EYE[portrait] ?? 30;

        // 读旋三格拼贴：发旋特写 / 星图 / 立绘眼睛特写
        const miniEdges = info.edges.map(([a, b]) => `<line x1="${info.fig[a][0]}" y1="${info.fig[a][1]}" x2="${info.fig[b][0]}" y2="${info.fig[b][1]}"/>`).join('');
        const miniPts = info.fig.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.09"/>`).join('');
        const collage = document.createElement('div');
        collage.className = 'read-collage';
        collage.innerHTML = `
          <div class="collage-panel cp-whorl">
            <div class="cp-whorl-img" style="background-image:url(assets/ui/heads/${headCfg.img});background-position:${wx}% ${wy}%"></div>
            <svg viewBox="0 0 100 100" class="cp-whorl-svg"><circle cx="50" cy="50" r="26" class="cp-ring"/><polygon points="50,34 54,46 66,50 54,54 50,66 46,54 34,50 46,46" fill="#9b1b30"/></svg>
            <span>发旋</span>
          </div>
          <div class="collage-panel cp-chart">
            <svg viewBox="-1.15 -1.15 2.3 2.3">${miniEdges}${miniPts}</svg>
            <span>星图</span>
          </div>
          <div class="collage-panel cp-eyes">
            <img src="assets/chars/${portrait}" alt="" style="object-position:50% ${eyeY}%;transform-origin:50% ${eyeY}%">
            <span>眸光</span>
          </div>`;
        el.appendChild(collage);

        // 读旋演出：画面先暗、四角星从发旋处放大盖满全屏、再切星图与拼贴
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const fx = document.createElement('div');
        fx.className = 'read-intro-fx';
        fx.innerHTML = `<div class="read-dim"></div><div class="read-flash-star" style="left:${cx}px;top:${cy}px"></div>`;
        el.appendChild(fx);
        if (window.gsap && !reduced) {
          const starFx = fx.querySelector('.read-flash-star');
          const dim = fx.querySelector('.read-dim');
          const panels = collage.querySelectorAll('.collage-panel');
          gsap.set(collage, { opacity: 1 });
          gsap.timeline({ onComplete: () => fx.remove() })
            .fromTo(dim, { opacity: 0 }, { opacity: 0.78, duration: 0.18, ease: 'power2.out' })
            .fromTo(starFx, { scale: 0.04, opacity: 1, rotation: 0 }, { scale: 36, rotation: 18, duration: 0.42, ease: 'power3.in' }, 0.14)
            .fromTo(panels, { x: -40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, stagger: 0.1, ease: 'power3.out' }, 0.42)
            .to(fx, { opacity: 0, duration: 0.34, ease: 'power2.out' }, 0.56);
        } else {
          setTimeout(() => fx.remove(), 120);
        }

        // 半透明星盘（宣纸白底上用墨线与酒红）：三道环 + 二十八宿刻度（南上、东左）
        const map = E('g', { class: 'starmap' }, svg);
        [R * .38, R * .68, R * .98].forEach((r, k) => E('circle', { cx, cy, r, class: 'orbit map-ring' + (k === 1 ? ' dashed' : '') }, map));
        const labelEls = [];
        XINGXIU.list.forEach((x, k) => {
          const a = -Math.PI / 2 - (k - 24) * Math.PI * 2 / 28, a2 = a + Math.PI / 28;
          E('line', { x1: cx + R * .98 * Math.cos(a2), y1: cy + R * .98 * Math.sin(a2), x2: cx + (R + 20) * Math.cos(a2), y2: cy + (R + 20) * Math.sin(a2), class: 'map-tick' }, map);
          const t = E('text', { x: cx + (R + 44) * Math.cos(a), y: cy + (R + 44) * Math.sin(a) + 8, class: 'map-label', 'text-anchor': 'middle' }, map);
          t.textContent = x.short; labelEls[k] = t;
        });
        [['南方朱雀', 0, -(R + 94), 'middle'], ['西方白虎', R + 98, 0, 'start'], ['北方玄武', 0, R + 96, 'middle'], ['东方青龙', -(R + 98), 0, 'end']].forEach(([n, dx, dy, anc]) => {
          const t = E('text', { x: cx + dx, y: cy + dy + 8, class: 'map-sx', 'text-anchor': anc }, map); t.textContent = n;
        });

        // 星位：目标宿的星形压在发旋上，并裁剪至不透明发丝轮廓内（避免窄发图星位飞出头发外）
        const S = R * .64;
        const fitStar = (dx0, dy0) => {
          const sx = cx + dx0, sy = cy + dy0;
          if (sy < 935 && inHair(sx, sy)) return [sx, sy];
          for (let sc = 0.94; sc >= 0.28; sc -= 0.04) {
            const px = cx + dx0 * sc, py = cy + dy0 * sc;
            if (py < 935 && Math.hypot(px - cx, py - cy) >= 54 && (!w2 || Math.hypot(px - w2.x, py - w2.y) >= 54) && inHair(px, py)) return [px, py];
          }
          const baseA = Math.atan2(dy0, dx0), baseR = Math.hypot(dx0, dy0);
          for (let da = 0.14; da <= Math.PI; da += 0.14) {
            for (const sgn of [1, -1]) {
              const a = baseA + sgn * da;
              for (let rr = Math.min(baseR, R * 0.8); rr >= R * 0.26; rr -= 18) {
                const px = cx + rr * Math.cos(a), py = cy + rr * Math.sin(a);
                if (py < 935 && (!w2 || Math.hypot(px - w2.x, py - w2.y) >= 54) && inHair(px, py)) return [px, py];
              }
            }
          }
          return [sx, Math.min(sy, 920)];
        };
        const stars = info.fig.map(([fx, fy]) => {
          let x = fx * S, y = fy * S; const r = Math.hypot(x, y);
          const rr = Math.max(R * .24, Math.min(R * .86, r || R * .24)), k = rr / (r || 1);
          if (!r) { x = rr; y = 0; } else { x *= k; y *= k; }
          const [sx, sy] = fitStar(x, y);
          const g = E('g', { class: 'xstar', transform: `translate(${sx.toFixed(1)},${sy.toFixed(1)})` });
          E('circle', { r: 22, class: 'xstar-glow' }, g);
          E('circle', { r: 6.5, class: 'xstar-core' }, g);
          E('circle', { r: 16, class: 'xstar-ring' }, g);
          return { x: sx, y: sy, lit: false, g };
        });
        const edgeG = E('g', { class: 'xedges' }, svg);
        stars.forEach(s => svg.appendChild(s.g));
        svg.appendChild(trail);

        let lit = 0, lastLitT = performance.now(), pullAcc = 0, warnT = 0;
        const status = () => `<div class="read-stat">星位 <b>${lit}</b> / ${stars.length}　　逆梳 <b>${result.pulls}</b></div>`;
        const intro = `${opTip('按住鼠标顺着发旋慢拖过星位点亮，再认出星宿', `初次体验：经过星位时手要慢；逆着发旋会扯疼${pro}。`)}<b>……？</b><br>分开头顶的时候，你看见了星。<br>是星图，正正压在${pro}的发旋上。<br><br>${pro}是<b>${spinName}</b>。<b>顺着发旋</b>往外梳，梳过星位，星就亮。<br>经过星位时手要<b>慢</b>。逆着梳，${pro}会疼。`;
        const say = (extra = '') => slip(intro + (extra ? `<div class="read-note">${extra}</div>` : '') + status(), '读旋');
        say();
        const segDist = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1; let t = ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy); };
        const note = (t) => { const now = performance.now(); if (now - warnT > 1600) { warnT = now; say(t); } };

        function light(s) {
          s.lit = true; lit++; lastLitT = performance.now(); s.g.classList.add('lit'); s.g.style.opacity = '';
          if (typeof Sfx !== 'undefined') Sfx.play('click');
          say(lit < stars.length ? '亮了一颗。' : '');
          if (lit === stars.length) { stop(); clearInterval(hintT); setTimeout(reveal, 500); }
        }
        const stop = dragComb({
          hover(p) { stars.forEach(s => { if (s.lit) return; const d = Math.hypot(p.x - s.x, p.y - s.y); s.g.style.opacity = d < 130 ? (0.1 + 0.3 * (1 - d / 130)).toFixed(2) : ''; }); },
          call: null,
        }.hover && Object.assign(seg => {
          const { p, last, dist, speed, cos } = seg;
          if (polar(p).r > R + 10) return;
          if (cos >= .72) {
            smoothAt(p);
            stars.forEach(s => {
              if (s.lit || segDist(s, last, p) > 34) return;
              if (speed <= 2.0) light(s);
              else { s.g.classList.remove('flick'); void s.g.getBBox(); s.g.classList.add('flick'); note('太快了——星光一闪就灭。慢一点经过它。'); }
            });
          } else if (cos <= -.15) {
            roughAt(p); pullAcc += dist;
            if (pullAcc >= 260) {
              pullAcc = 0; result.pulls++; result.broken++; result.fallen++; result.fengsheng += pullFeng;
              dropHair(p, true); shake(); note(`${pro}轻轻嘶了一声。<br>逆着旋梳，会扯疼人。`);
            }
          } else if (cos > .3) smoothAt(p, .97);
        }, { hover(p) { stars.forEach(s => { if (s.lit) return; const d = Math.hypot(p.x - s.x, p.y - s.y); s.g.style.opacity = d < 130 ? (0.1 + 0.3 * (1 - d / 130)).toFixed(2) : ''; }); } }));
        // 久没进展：没亮的星位轻轻闪一下
        const hintT = setInterval(() => {
          if (performance.now() - lastLitT < 9000) return;
          lastLitT = performance.now();
          stars.forEach(s => { if (!s.lit) { s.g.classList.remove('hint'); void s.g.getBBox(); s.g.classList.add('hint'); } });
        }, 1000);

        // 星位全亮 → 连线成形 → 认宿
        function reveal() {
          info.edges.forEach(([a, b], k) => {
            const l = E('line', { x1: stars[a].x, y1: stars[a].y, x2: stars[b].x, y2: stars[b].y, class: 'xedge' }, edgeG);
            l.style.animationDelay = (k * .12) + 's';
          });
          const cands = [info, ...XINGXIU.neighbors(info.name)].sort(() => Math.random() - .5);
          const s = slip(`<b>星位齐了</b><br>这几颗星连起来，是哪一宿？<br>翻开手札对一对。认错了，要再看一眼——<b>青丝</b>会短一截。<div class="xx-cards"></div>` + status(), '认宿');
          const box = s.querySelector('.xx-cards');
          cands.forEach(c => {
            const card = document.createElement('button'); card.className = 'xx-card';
            const mini = document.createElementNS(NS, 'svg'); mini.setAttribute('viewBox', '-1.1 -1.1 2.2 2.2');
            c.edges.forEach(([a, b]) => E('line', { x1: c.fig[a][0], y1: c.fig[a][1], x2: c.fig[b][0], y2: c.fig[b][1] }, mini));
            c.fig.forEach(([x, y]) => E('circle', { cx: x, cy: y, r: .09 }, mini));
            card.appendChild(mini); card.insertAdjacentHTML('beforeend', `<span>${c.name}</span>`);
            card.onclick = e => {
              e.stopPropagation(); if (card.disabled) return;
              if (c !== info) {
                result.misses++; card.disabled = true; card.classList.add('wrong'); shake();
                card.querySelector('span').textContent = '不是它'; return;
              }
              success();
            };
            box.appendChild(card);
          });
        }
        function success() {
          result.star = info.name;
          result.qingsi = -(qCost + result.misses * mCost);
          const k = info.i, a = -Math.PI / 2 - (k - 24) * Math.PI * 2 / 28;
          labelEls[k].classList.add('on');
          Decor.star(map, cx + (R + 48) * Math.cos(a), cy + (R + 48) * Math.sin(a) - 1, 30);
          map.appendChild(labelEls[k]);
          root.classList.add('read-done');

          const secondName = opt.secondStar || (w2 ? '紫微' : null);
          let secondG = null;
          if (secondName) {
            result.secondStar = secondName;
            // 第二旋小星图（紫微：第二旋 / 头顶正中自动浮现，无需再梳）
            const sx2 = w2 ? w2.x : cx, sy2 = w2 ? w2.y : cy - 118;
            secondG = E('g', { class: 'second-star-g' }, svg);
            E('circle', { cx: sx2, cy: sy2, r: 72, class: 'zw-halo' }, secondG);
            E('circle', { cx: sx2, cy: sy2, r: 56, class: 'zw-orbit' }, secondG);
            const zwPts = [[0, -36], [-26, -12], [26, -12], [-30, 22], [30, 22], [0, 0]];
            const zwEdges = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [5, 0], [5, 3], [5, 4]];
            zwEdges.forEach(([ai, bi], idx) => {
              const l = E('line', { x1: sx2 + zwPts[ai][0], y1: sy2 + zwPts[ai][1], x2: sx2 + zwPts[bi][0], y2: sy2 + zwPts[bi][1], class: 'zw-edge' }, secondG);
              l.style.animationDelay = (0.35 + idx * 0.08) + 's';
            });
            zwPts.forEach(([px, py], idx) => {
              if (idx === zwPts.length - 1) {
                const centerStar = Decor.star(secondG, sx2 + px, sy2 + py, 15, 'zw-core-star', '#9b1b30');
                centerStar.style.opacity = '0.95';
              } else {
                E('circle', { cx: sx2 + px, cy: sy2 + py, r: 4.5, class: 'zw-dot' }, secondG);
              }
            });
            const lbl = E('text', { x: sx2, y: sy2 + 96, 'text-anchor': 'middle', class: 'zw-label' }, secondG);
            lbl.textContent = `第二旋 · ${secondName}`;
            const sub = E('text', { x: sx2, y: sy2 + 122, 'text-anchor': 'middle', class: 'zw-sub' }, secondG);
            sub.textContent = '天心自现';
            if (window.gsap) {
              gsap.fromTo(secondG, { opacity: 0, scale: 0.72, transformOrigin: `${sx2}px ${sy2}px` }, { opacity: 1, scale: 1, duration: 0.65, delay: 0.28, ease: 'power3.out' });
            }
          }

          slip(`<b class="big">${info.name}</b>${secondName ? ` <span class="second-star-badge">· ${secondName}</span>` : ''}<br>${opt.starNote || info.note}<br><br>` +
            `${secondName ? `<div class="read-note">第二旋浮现：<b>${secondName}</b>——第二个旋里另有帝星隐现，不必再梳。</div><br>` : ''}` +
            `<div class="read-cost">青丝 <b>${result.qingsi}</b>${result.fengsheng ? `　风声 <b>+${result.fengsheng}</b>` : ''}</div>` +
            `${opt.firstRead ? '手札里多了一页：<b>星盘</b>。' : ''}`, '读旋');
          root.appendChild(btn('继续', () => { root.querySelector('.mini-btn')?.remove(); map.remove(); edgeG.remove(); secondG?.remove(); stars.forEach(s => s.g.remove()); root.classList.remove('reading', 'read-done'); knotG.style.display = ''; next(); }));
        }
      }

      function style() {
        slip(`${opTip('结合主家要求，点击沿星轨排开的发式')}<b>主家要求</b><br>${opt.styleHint || '选一个合适的发式。'}`, '盘髻');
        const box = document.createElement('div');
        box.className = 'style-arc';
        box.innerHTML = `<svg class="style-orbit-svg" viewBox="0 0 618 550" preserveAspectRatio="none"><path d="M16,184 Q309,44 602,148" class="orbit wine-line"/><path d="M36,218 Q329,86 590,186" class="orbit dashed"/></svg>`;
        const items = opt.styles || [];
        const arcPos = items.length <= 2 ? [[92, 92], [326, 56]] : [[2, 70], [210, 26], [418, 50]];
        items.forEach((s, idx) => {
          const meta = bunMeta(s.name);
          const [px, py] = arcPos[idx % arcPos.length];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'style-medallion';
          b.style.left = px + 'px';
          b.style.top = py + 'px';
          b.innerHTML = `<div class="style-ring-wrap"><img class="style-thumb" src="assets/ui/parts/${meta.img}" alt=""></div><div class="style-meta"><b class="style-vname">${s.name}</b><small>${s.desc || meta.desc}</small></div>`;
          b.onclick = e => {
            e.stopPropagation();
            if (box.dataset.picked) return;
            box.dataset.picked = '1';
            if (typeof Sfx !== 'undefined') Sfx.play('click');
            b.classList.add('picked');
            [...box.querySelectorAll('.style-medallion')].forEach(el => { if (el !== b) el.classList.add('dimmed'); });
            result.style = s.name; result.styleOk = !!s.ok;
            root.classList.add('styled-done');
            const bunImg = E('image', { href: `assets/ui/parts/${meta.img}`, x: cx - 210, y: cy - 245, width: 420, height: 480, class: 'bun-img', preserveAspectRatio: 'xMidYMid meet' }, svg);
            if (window.gsap) gsap.fromTo(bunImg, { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' });
            Decor.star(svg, cx + 150, cy - 125, 16);
            const verdict = s.ok ? '甚合心意' : '略欠妥帖';
            const whyHtml = !s.ok && s.why ? `<div class="read-note">${s.why}</div>` : '';
            slip(`<b>${s.name} · ${verdict}</b><br>${s.note || ''}${whyHtml}`, '盘髻');
            setTimeout(() => box.remove(), 900);
            setTimeout(next, 1450);
          };
          box.appendChild(b);
        });
        root.appendChild(box);
      }

      function collect() {
        const n = Math.max(1, result.fallen);
        slip(`${opTip('点击下方纸签，决定落发去向')}梳下来的头发：<b>${n}</b> 缕。<br>行规：<b>落发不留宅</b>。梳下的头发一根不能留在主家。${opt.watched ? '<br><br>师父在旁边看着。' : ''}`, '收发');
        const box = document.createElement('div'); box.className = 'style-choices collect-tags';
        const choose = (k, txt) => {
          if (typeof Sfx !== 'undefined') Sfx.play('click');
          if (typeof Engine !== 'undefined' && Engine.state()?.vars) Engine.state().vars.comb_tutorial_done = 1;
          result.collect = k; box.remove(); slip(txt, '收发');
          setTimeout(() => { close(); done(result); }, 1300);
        };
        const addTag = (label, enabled, why, onPick) => {
          const wrap = document.createElement('div');
          wrap.className = 'collect-opt';
          const b = btn(label, onPick);
          if (!enabled) b.disabled = true;
          wrap.appendChild(b);
          if (!enabled && why) wrap.insertAdjacentHTML('beforeend', `<span class="collect-why">${why}</span>`);
          box.appendChild(wrap);
        };
        addTag('当众烧掉', true, '', () => choose('burn', '火盆里一缕青烟。规矩做足了。'));
        addTag('封好交还主家', !!opt.allowReturn, '主家未曾索要', () => choose('return', '你用红纸包好，双手递还。'));
        addTag('悄悄收进发囊', !!opt.allowHide, opt.watched ? '师父在旁看着' : '此回无隙可藏', () => choose('hide', '你把那缕头发卷进袖里的黑布发囊。心跳快了一拍。'));
        root.appendChild(box);
      }
      run(stages[0]);
    });
  }

  // ───────── 结发（合股 → 绕结 → 收紧 → 封结 / 解结：松股 → 逆绕 → 抽线 → 散结） ─────────
  // opt: { kind: 'tongxin'|'tishen'|'changsheng'|'jie', who: ['卢良娣','太子'], colors: ['black','brown'], loops, costPerLoop, allowLive, tutorial }
  // 返回：{ mode: 'dead'|'live'|'fail', loops, slips, qingsiCost }
  function knot(opt = {}) {
    return new Promise(done => {
      const kind = opt.kind || 'tongxin';
      const isJie = kind === 'jie';
      const CFG = {
        tongxin: { name: '同心', full: '同心结', loops: 3, tol: 28, bg: 'donggong_room.jpg', desc: '双环相扣，两人的缘系在一起。' },
        tishen: { name: '替身', full: '替身结', loops: 5, tol: 22, bg: 'zheng_chamber.jpg', desc: '八字转圜，把一人的祸转到另一人身上。' },
        changsheng: { name: '长生', full: '长生结', loops: 7, tol: 18, bg: 'observatory_night.jpg', desc: '七圈螺旋深扣，越往里绕青丝耗得越沉。' },
        jie: { name: '解结', full: '解结', loops: 3, tol: 24, bg: 'corridor_rain.jpg', desc: '逆向拆解旧结，把系死的命数放开。' },
      };
      const cfg = CFG[kind] || CFG.tongxin;
      const totalLoops = opt.loops || cfg.loops;
      const tol = opt.tolerance || cfg.tol;
      const costPerLoop = opt.costPerLoop ?? 2;
      const allowLive = isJie ? false : opt.allowLive !== false;
      const useTutorial = opt.tutorial !== false;
      const who = Array.isArray(opt.who) && opt.who.length >= 2 ? opt.who : ['甲', '乙'];

      const PAL = {
        black: { stroke: '#1b1a1c', edge: '#0e0d0f', hi: '#524e56' },
        brown: { stroke: '#5c3823', edge: '#2b190e', hi: '#915f40' },
        silver: { stroke: '#e2dfd8', edge: '#6d6964', hi: '#ffffff' },
      };
      const resolveColor = (cOpt, name, fallbackBrown = false) => {
        if (cOpt) {
          const s = String(cOpt).toLowerCase();
          if (s.includes('silver') || s.includes('white') || s.includes('银') || s.includes('白')) return PAL.silver;
          if (s.includes('brown') || s.includes('棕') || s.includes('褐')) return PAL.brown;
          if (s.includes('black') || s.includes('ink') || s.includes('黑') || s.includes('墨')) return PAL.black;
          if (cOpt.startsWith('#')) return { stroke: cOpt, edge: '#111012', hi: '#8d8a8e' };
        }
        if (/何|婆|老|太妃|太后|白/.test(name)) return PAL.silver;
        if (/太子|殷|帝|王/.test(name) || fallbackBrown) return PAL.brown;
        return PAL.black;
      };
      const cols = Array.isArray(opt.colors) ? opt.colors : null;
      const hc1 = resolveColor(cols?.[0], who[0], false);
      let hc2 = resolveColor(cols?.[1], who[1], false);
      if (!cols && hc1.stroke === hc2.stroke) hc2 = resolveColor(null, who[1], true);

      const el = open('knot');
      let qRemain = typeof Engine !== 'undefined' && Engine.state() ? (Engine.state().vars.qingsi ?? 100) : 100;
      let qingsiCost = 0, doneLoops = 0, slips = 0, finalMode = 'fail';

      el.insertAdjacentHTML('beforeend',
        `<div class="scr-bg profile-band divine-band" style="background-image:url(assets/bg/${opt.bg || cfg.bg})"></div>
         <div class="divine-veil" aria-hidden="true"></div>
         <div class="knot-qingsi" title="青丝"><div class="knot-qingsi-line"></div><span class="knot-qingsi-num"></span><span class="knot-qingsi-delta"></span></div>
         <h2 class="split-h2">${isJie ? '解<b>结</b>' : '结<b>发</b>'}</h2><div class="script-title">${cfg.full}</div>
         <div class="stage-bar"></div>`);

      const qLineEl = el.querySelector('.knot-qingsi-line');
      const qNumEl = el.querySelector('.knot-qingsi-num');
      const qDeltaEl = el.querySelector('.knot-qingsi-delta');
      const syncQingsi = (cutDelta = 0) => {
        if (cutDelta > 0) {
          qingsiCost += cutDelta;
          qRemain = Math.max(0, qRemain - cutDelta);
          qLineEl.classList.remove('cut'); void qLineEl.offsetWidth; qLineEl.classList.add('cut');
          qDeltaEl.textContent = '-' + cutDelta;
          qDeltaEl.classList.remove('pop'); void qDeltaEl.offsetWidth; qDeltaEl.classList.add('pop');
        }
        qLineEl.style.height = (qRemain / 100 * 1080) + 'px';
        qNumEl.textContent = '青丝 ' + qRemain;
      };
      syncQingsi(0);

      const svg = E('svg', { viewBox: '0 0 1920 1080', class: 'full knot-svg' });
      el.appendChild(svg);
      Decor.star(svg, 660, 500, 290, 'star4', 'rgba(155,27,48,.10)');
      Decor.star(svg, 330, 240, 14, 'star4', 'var(--ink)');
      Decor.star(svg, 1140, 210, 18, 'star4', '#9b1b30');
      E('ellipse', { cx: 790, cy: 505, rx: 520, ry: 250, transform: 'rotate(-8 790 505)', class: 'orbit wine-line' }, svg);
      E('ellipse', { cx: 810, cy: 520, rx: 720, ry: 370, transform: 'rotate(12 810 520)', class: 'orbit dashed' }, svg);
      Decor.hexBand(svg, 965, 62, 288);

      const workG = E('g', { class: 'knot-work' }, svg);
      const stages = ['merge', 'wind', 'tighten', 'seal'];
      const names = isJie
        ? { merge: '松股', wind: '逆绕', tighten: '抽线', seal: '散结' }
        : { merge: '合股', wind: '绕结', tighten: '收紧', seal: '封结' };
      const mark = makeStageBar(el, stages, names);
      const cx = 790, cy = 505;
      const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const shake = () => { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 250); };
      const opTip = txt => `<div class="op-tip"><img class="op-star" src="assets/ui/parts/star_red.png" alt=""><div class="op-txt">${txt}</div></div>`;

      // 生成各类结的标准采样路径（每段闭合或连续点列，用于虚线引导、防跨交叉跳转追踪及真实发丝叠加）
      function buildKnotPath() {
        const pts = [];
        if (kind === 'changsheng') {
          const steps = totalLoops * 96;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const a = -Math.PI / 2 + u * totalLoops * Math.PI * 2;
            const r = 225 - u * 115;
            pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
          }
          return { pts, perLap: 96, singleCyclePts: null, rings: null };
        }
        const lapN = 120;
        const sampleOne = [];
        if (kind === 'tishen') {
          // 8 字形竖向双环：起于顶心 (cx, cy - 210)
          for (let i = 0; i <= lapN; i++) {
            const t = i / lapN;
            sampleOne.push({ x: cx + 142 * Math.sin(4 * Math.PI * t), y: cy - 210 * Math.cos(2 * Math.PI * t) });
          }
        } else {
          // 同心结 / 解结：两个左右精确相交的双环（dx=88, R=146，交角 A = acos(88/146)）
          const halfN = lapN / 2, A = Math.acos(88 / 146), sweep = Math.PI * 2 - 2 * A;
          for (let i = 0; i <= lapN; i++) {
            if (i <= halfN) {
              const a = -A - (i / halfN) * sweep;
              sampleOne.push({ x: cx - 88 + 146 * Math.cos(a), y: cy + 146 * Math.sin(a) });
            } else {
              const b = (Math.PI - A) - ((i - halfN) / halfN) * sweep;
              sampleOne.push({ x: cx + 88 + 146 * Math.cos(b), y: cy + 146 * Math.sin(b) });
            }
          }
        }
        if (kind === 'jie') sampleOne.reverse();
        for (let lp = 0; lp < totalLoops; lp++) {
          const skip = lp === 0 ? 0 : 1;
          for (let i = skip; i < sampleOne.length; i++) pts.push({ ...sampleOne[i] });
        }
        return {
          pts,
          perLap: lapN,
          singleCyclePts: sampleOne,
          rings: (kind === 'tongxin' || kind === 'jie') ? [[cx - 88, cy, 146], [cx + 88, cy, 146]] : null,
        };
      }
      const knotPath = buildKnotPath();
      const pathStr = arr => arr.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

      const drawWovenKnot = (parent, loopsCount, scale = 1, tensionRatio = 0, centerY = cy) => {
        const g = E('g', { transform: `translate(${cx},${centerY}) scale(${scale}) translate(${-cx},${-cy})` }, parent);
        const guideSource = knotPath.singleCyclePts || knotPath.pts;
        const maxLoops = Math.min(totalLoops, Math.max(1, loopsCount));
        for (let k = 0; k < maxLoops; k++) {
          const shrink = 1 - k * 0.02 - tensionRatio * 0.07;
          const phase = k * 1.15;
          let loopPts;
          if (kind === 'changsheng') {
            const s = k * knotPath.perLap, e = Math.min(knotPath.pts.length, (k + 1) * knotPath.perLap + 1);
            loopPts = knotPath.pts.slice(s, e);
          } else {
            loopPts = guideSource;
          }
          const dStr = loopPts.map((p, i) => {
            const wave = Math.sin(i * 0.22 + phase) * (1.8 + k * 0.35);
            const px = cx + (p.x - cx) * shrink + wave;
            const py = cy + (p.y - cy) * shrink + Math.cos(i * 0.22 + phase) * 1.2;
            return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`;
          }).join(' ');
          E('path', { d: dStr, fill: 'none', stroke: hc1.stroke, 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .88 }, g);
          E('path', { d: dStr, fill: 'none', stroke: hc2.stroke, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '14 6', opacity: .88 }, g);
        }
        return g;
      };

      const STAGE_TIPS = isJie
        ? {
            merge: { t: '松股', b: `顺着旧结理清 <b class="nowrap">${who[0]}</b> 与 <b class="nowrap">${who[1]}</b> 绞在一起的两缕发梢。<br>按住左键将左侧发梢拉至右侧发梢点齐，预备拆解。` },
            wind: { t: '逆绕', b: `按住左键从<b>酒红四角星</b>处出发，逆着旧纹沿着虚线退绕 <b>${totalLoops} 圈</b>。<br>偏离虚线会滑脱重绕本圈；滑脱 <b>3 次</b>即告失败。每解一圈左侧青丝短一截（-${costPerLoop}）。` },
            tighten: { t: '抽线', b: '按住<b>空格键</b>或<b>鼠标左键</b>拉动张力条。<br>待标线进入<b>酒红「抽开」段</b>松手即可散结；拉进顶端<b>黑色</b>会扯断头发并多扣 2 青丝重来。' },
            seal: { t: '散结', b: '旧结已然松散。点击右侧纸签「收好」结束解结。' },
          }
        : {
            merge: { t: '合股', b: `把 <b class="nowrap">${who[0]}</b> 与 <b class="nowrap">${who[1]}</b> 的两缕发梢并成一股。<br>按住左键拖动左侧发梢红点，移到右侧红点上即可吸附合一。` },
            wind: { t: '绕结', b: `按住左键，从<b>酒红四角星</b>处出发，沿着星轨虚线慢慢绕完 <b>${totalLoops} 圈</b>。<br>偏离虚线超过容差会<b>滑脱</b>重绕本圈；滑脱 <b>3 次</b>结发即告失败。<br>每绕一圈，左侧青丝都会短一截（-${costPerLoop}）。` },
            tighten: { t: '收紧', b: `按住<b>空格键</b>或<b>鼠标左键</b>拉紧发结，右侧张力条会往上涨。<br>${allowLive ? '<b>淡酒红段</b>为活扣，<b>深酒红段</b>为死结，' : '<b>深酒红段</b>为死结，'}顶端<b>黑色</b>会扯断头发。看准停下时松手。` },
            seal: { t: '封结', b: '这一枚结发已然成契。点击右侧纸签「收好」带回手边。' },
          };

      let curStage = null;
      const runStage = s => {
        curStage = s; mark(s);
        const startFn = () => ({ merge, wind, tighten, seal })[s]();
        if (useTutorial && typeof Engine !== 'undefined' && Engine.showTip) Engine.showTip(STAGE_TIPS[s], startFn, `knot_stage_${isJie ? 'jie_' : ''}${s}`);
        else startFn();
      };

      // ① 合股 / 松股
      function merge() {
        workG.innerHTML = '';
        slip(isJie
          ? `${opTip('把两缕绞在一起的发梢理齐。')}旧结里纠缠着两缕发丝：一缕是<b class="nowrap">${who[0]}</b>，一缕是<b class="nowrap">${who[1]}</b>。<br><br>按住左键，把<b>左边发梢</b>拖到<b>右边发梢</b>点齐，方可顺纹逆解。`
          : `${opTip('把两缕头发的发梢并在一起。')}画面上方垂着两缕头发：一缕是<b class="nowrap">${who[0]}</b>，一缕是<b class="nowrap">${who[1]}</b>。<br><br>按住左键，把<b>左边发梢</b>的酒红小圆点拖到<b>右边发梢</b>上合并。`, names.merge);
        const lRoot = { x: cx - 175, y: 195 }, rRoot = { x: cx + 175, y: 195 };
        let lTip = { x: cx - 145, y: 655 };
        const rTip = { x: cx + 145, y: 655 };

        E('text', { x: lRoot.x, y: lRoot.y - 24, 'text-anchor': 'middle', class: 'knot-who-lbl' }, workG).textContent = who[0];
        E('text', { x: rRoot.x, y: rRoot.y - 24, 'text-anchor': 'middle', class: 'knot-who-lbl' }, workG).textContent = who[1];
        const targetPulse = E('circle', { cx: rTip.x, cy: rTip.y, r: 30, class: 'knot-target-pulse' }, workG);

        const strandPath = (root, tip, sway) => `M${root.x},${root.y} C${root.x + sway},${root.y + 170} ${tip.x - sway * 0.6},${tip.y - 160} ${tip.x},${tip.y}`;
        const lEdge = E('path', { d: strandPath(lRoot, lTip, -36), fill: 'none', stroke: hc1.edge, 'stroke-width': 13, 'stroke-linecap': 'round' }, workG);
        const lHair = E('path', { d: strandPath(lRoot, lTip, -36), fill: 'none', stroke: hc1.stroke, 'stroke-width': 9, 'stroke-linecap': 'round' }, workG);
        const lHi = E('path', { d: strandPath(lRoot, lTip, -36), fill: 'none', stroke: hc1.hi, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: .55 }, workG);
        const rEdge = E('path', { d: strandPath(rRoot, rTip, 36), fill: 'none', stroke: hc2.edge, 'stroke-width': 13, 'stroke-linecap': 'round' }, workG);
        const rHair = E('path', { d: strandPath(rRoot, rTip, 36), fill: 'none', stroke: hc2.stroke, 'stroke-width': 9, 'stroke-linecap': 'round' }, workG);
        const rHi = E('path', { d: strandPath(rRoot, rTip, 36), fill: 'none', stroke: hc2.hi, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: .55 }, workG);

        const guideDash = E('line', { x1: lTip.x, y1: lTip.y, x2: rTip.x, y2: rTip.y, class: 'orbit dashed' }, workG);
        const rDot = E('circle', { cx: rTip.x, cy: rTip.y, r: 14, class: 'knot-end-dot target' }, workG);
        const lDot = E('circle', { cx: lTip.x, cy: lTip.y, r: 16, class: 'knot-end-dot drag' }, workG);
        const lHit = E('circle', { cx: lTip.x, cy: lTip.y, r: 44, fill: 'transparent', class: 'knot-drag-hit' }, workG);

        const redrawLeft = () => {
          const d = strandPath(lRoot, lTip, -32);
          lEdge.setAttribute('d', d); lHair.setAttribute('d', d); lHi.setAttribute('d', d);
          lDot.setAttribute('cx', lTip.x); lDot.setAttribute('cy', lTip.y);
          lHit.setAttribute('cx', lTip.x); lHit.setAttribute('cy', lTip.y);
          guideDash.setAttribute('x1', lTip.x); guideDash.setAttribute('y1', lTip.y);
        };

        let dragging = false, merged = false;
        const onDown = e => {
          if (merged) return;
          const p = toSvg(e);
          if (Math.hypot(p.x - lTip.x, p.y - lTip.y) <= 58) { dragging = true; lDot.classList.add('active'); }
        };
        const onMove = e => {
          if (!dragging || merged) return;
          const p = toSvg(e);
          lTip = { x: Math.max(cx - 320, Math.min(cx + 320, p.x)), y: Math.max(300, Math.min(820, p.y)) };
          redrawLeft();
          if (Math.hypot(lTip.x - rTip.x, lTip.y - rTip.y) <= 46) {
            merged = true; dragging = false; cleanup();
            if (typeof Sfx !== 'undefined') Sfx.play('click');
            const mid = { x: cx, y: 665 };
            const dL = strandPath(lRoot, mid, -14), dR = strandPath(rRoot, mid, 14);
            lEdge.setAttribute('d', dL); lHair.setAttribute('d', dL); lHi.setAttribute('d', dL);
            rEdge.setAttribute('d', dR); rHair.setAttribute('d', dR); rHi.setAttribute('d', dR);
            targetPulse.remove(); guideDash.remove(); rDot.remove(); lDot.remove(); lHit.remove();
            Decor.star(workG, mid.x, mid.y, 18);
            slip(isJie ? '两缕旧发理顺对齐，预备逆向拆解。' : '两缕发梢吸附合一，已并成一股。', names.merge);
            setTimeout(() => runStage('wind'), 620);
          }
        };
        const onUp = () => { dragging = false; lDot.classList.remove('active'); };
        const cleanup = () => {
          svg.removeEventListener('mousedown', onDown);
          removeEventListener('mousemove', onMove);
          removeEventListener('mouseup', onUp);
        };
        svg.addEventListener('mousedown', onDown);
        addEventListener('mousemove', onMove);
        addEventListener('mouseup', onUp);
      }

      // ② 绕结
      function wind() {
        workG.innerHTML = '';
        if (knotPath.rings) {
          knotPath.rings.forEach(([rx, ry, r]) => E('circle', { cx: rx, cy: ry, r, class: 'orbit knot-subring' }, workG));
        }
        const guideD = kind === 'changsheng' ? pathStr(knotPath.pts) : pathStr(knotPath.singleCyclePts || knotPath.pts);
        E('path', { d: guideD, class: 'knot-guide-halo' }, workG);
        E('path', { d: guideD, class: 'knot-guide-path' }, workG);

        const woundG = E('g', { class: 'knot-wound-loops' }, workG);
        const activeEdge = E('path', { d: '', fill: 'none', stroke: hc1.edge, 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, workG);
        const activeHair = E('path', { d: '', fill: 'none', stroke: hc1.stroke, 'stroke-width': 7.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, workG);
        const activeTwin = E('path', { d: '', fill: 'none', stroke: hc2.stroke, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '12 6' }, workG);

        const pts = knotPath.pts, perLap = knotPath.perLap;
        const startP = pts[0];
        const startStarG = Decor.star(workG, startP.x, startP.y, 15, 'star4 knot-start-star', '#9b1b30');
        const tipBead = E('circle', { cx: startP.x, cy: startP.y, r: 10, class: 'knot-end-dot drag' }, workG);
        const tipRing = E('circle', { cx: startP.x, cy: startP.y, r: tol, class: 'knot-tol-ring' }, workG);

        const updateSlip = (note = '') => {
          slip(`${opTip(`${isJie ? '逆向' : ''}按住左键从酒红四角星沿虚线${isJie ? '退绕散结' : '绕结'}（${cfg.desc}）`)}当前进度：<b>第 ${Math.min(doneLoops + 1, totalLoops)} / ${totalLoops} 圈</b>　　容差 <b>${tol}px</b><br>滑脱次数：<b>${slips}</b> / 3　　已耗青丝：<b>${qingsiCost}</b>` + (note ? `<div class="read-note">${note}</div>` : ''), names.wind);
        };
        updateSlip();

        let curIdx = 0, lapStartIdx = 0, down = false, finished = false, lastDragPt = null, downPt = null, onTrack = false;
        const syncTip = idx => {
          const pt = pts[Math.min(idx, pts.length - 1)];
          tipBead.setAttribute('cx', pt.x); tipBead.setAttribute('cy', pt.y);
          tipRing.setAttribute('cx', pt.x); tipRing.setAttribute('cy', pt.y);
          const slice = pts.slice(lapStartIdx, idx + 1);
          const d = slice.length >= 2 ? pathStr(slice) : '';
          activeEdge.setAttribute('d', d); activeHair.setAttribute('d', d); activeTwin.setAttribute('d', d);
        };
        const commitLoopLayer = loopIdx => {
          const s = loopIdx * perLap, e = Math.min(pts.length, (loopIdx + 1) * perLap + 1);
          const seg = pts.slice(s, e);
          const shrink = 1 - loopIdx * 0.018;
          const d = seg.map((p, i) => `${i === 0 ? 'M' : 'L'}${(cx + (p.x - cx) * shrink).toFixed(1)},${(cy + (p.y - cy) * shrink).toFixed(1)}`).join(' ');
          E('path', { d, fill: 'none', stroke: hc1.stroke, 'stroke-width': 7.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .88 }, woundG);
          E('path', { d, fill: 'none', stroke: hc2.stroke, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '12 6', opacity: .88 }, woundG);
        };
        const segDist = (p, a, b) => {
          const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1;
          const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2));
          return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy);
        };

        const cleanup = () => {
          svg.removeEventListener('mousedown', onDown);
          removeEventListener('mousemove', onMove);
          removeEventListener('mouseup', onUp);
        };
        const triggerSlip = () => {
          down = false; onTrack = false; slips++; shake();
          curIdx = lapStartIdx; syncTip(curIdx);
          if (slips >= 3) {
            finished = true; cleanup(); finalMode = 'fail';
            startStarG.remove(); tipRing.remove();
            slip(`滑脱已达 <b>3 次</b>，指间青丝尽散。<br><br><div class="read-cost">本次共绕成 <b>${doneLoops}</b> 圈　青丝 <b>-${qingsiCost}</b></div>`, '失败');
            el.appendChild(btn('收手', () => { close(); done({ mode: 'fail', loops: doneLoops, slips, qingsiCost }); }));
            return;
          }
          updateSlip(`手一滑，发丝偏离星轨！退回第 ${doneLoops + 1} 圈起点（尚可滑脱 ${3 - slips} 次）。`);
        };
        const onDown = e => {
          if (finished) return;
          const p = toSvg(e), tip = pts[curIdx];
          if (Math.hypot(p.x - tip.x, p.y - tip.y) <= Math.max(48, tol + 20)) {
            down = true; lastDragPt = p; downPt = p;
            onTrack = Math.hypot(p.x - tip.x, p.y - tip.y) <= tol;
          }
        };
        const onMove = e => {
          if (!down || finished) return;
          const p = toSvg(e);
          if (lastDragPt && Math.hypot(p.x - lastDragPt.x, p.y - lastDragPt.y) < 3) return;
          lastDragPt = p;
          const winLo = Math.max(lapStartIdx, curIdx - 4);
          const winHi = Math.min(pts.length - 1, curIdx + Math.round(perLap * 0.28));
          let bestD = Infinity, bestJ = curIdx;
          for (let j = winLo; j < winHi; j++) {
            const d = segDist(p, pts[j], pts[j + 1]);
            if (d < bestD) { bestD = d; bestJ = j + 1; }
          }
          if (bestD <= tol) onTrack = true;
          else if (onTrack || (downPt && Math.hypot(p.x - downPt.x, p.y - downPt.y) > 14)) { triggerSlip(); return; }
          if (bestJ > curIdx) {
            curIdx = bestJ; syncTip(curIdx);
            const nextThreshold = Math.min(pts.length - 1, (doneLoops + 1) * perLap);
            if (curIdx >= nextThreshold) {
              commitLoopLayer(doneLoops);
              doneLoops++; syncQingsi(costPerLoop);
              if (typeof Sfx !== 'undefined') Sfx.play('click');
              lapStartIdx = curIdx;
              if (doneLoops >= totalLoops) {
                finished = true; down = false; cleanup();
                activeEdge.setAttribute('d', ''); activeHair.setAttribute('d', ''); activeTwin.setAttribute('d', '');
                tipRing.remove(); tipBead.remove(); startStarG.remove();
                setTimeout(() => runStage('tighten'), 450);
                return;
              }
              const np = pts[curIdx];
              startStarG.setAttribute('transform', `translate(${np.x},${np.y}) scale(${15 / 48})`);
              updateSlip(`第 ${doneLoops} 圈绕毕（青丝 -${costPerLoop}），请继续下一圈。`);
            }
          }
        };
        const onUp = () => { down = false; };
        svg.addEventListener('mousedown', onDown);
        addEventListener('mousemove', onMove);
        addEventListener('mouseup', onUp);
      }

      // ③ 收紧
      function tighten() {
        workG.innerHTML = '';
        let previewG = drawWovenKnot(workG, doneLoops, 0.96, 0);
        const liveLo = 38, liveHi = 62;
        const deadLo = allowLive ? liveHi : 46, deadHi = 86;

        const barH = 390, barW = 36, barX = 1140, barY = 305;
        const gaugeG = E('g', { class: 'tension-svg' }, workG);
        E('rect', { x: barX, y: barY, width: barW, height: barH, class: 'tension-frame' }, gaugeG);
        const segRect = (p0, p1, cls, label) => {
          const y1 = barY + barH * (1 - p1 / 100), y0 = barY + barH * (1 - p0 / 100);
          E('rect', { x: barX + 1, y: y1, width: barW - 2, height: y0 - y1, class: 'tzone ' + cls }, gaugeG);
          const midY = (y0 + y1) / 2;
          E('line', { x1: barX + barW, y1: midY, x2: barX + barW + 14, y2: midY, class: 'tension-tick' }, gaugeG);
          const tx = E('text', { x: barX + barW + 22, y: midY + 7, class: 'tension-lbl lbl-' + cls }, gaugeG);
          tx.textContent = label;
        };
        segRect(deadHi, 100, 'tz-snap', '扯断（青丝 -2）');
        segRect(deadLo, deadHi, 'tz-dead', isJie ? '抽开' : '死结');
        if (allowLive) segRect(liveLo, liveHi, 'tz-live', '活扣');
        const fillBar = E('rect', { x: barX + 4, y: barY + barH, width: barW - 8, height: 0, class: 'tension-fill' }, gaugeG);
        const marker = E('polygon', { points: `${barX - 16},0 ${barX - 4},-7 ${barX - 4},7`, transform: `translate(0,${barY + barH})`, class: 'tension-needle' }, gaugeG);

        const updateSlip = (note = '') => {
          slip(isJie
            ? `${opTip('按住空格键或下方「抽线」按钮不放，待标线落入「抽开」段再松手')}将张力稳稳拉到<b>深酒红「抽开」段</b>，便能把旧结顺势抽出。<br><br>拉进顶端<b>黑色</b>会崩断头发（青丝多扣 <b>2</b>），需回到此处重抽。` + (note ? `<div class="read-note">${note}</div>` : '')
            : `${opTip('按住空格键或下方「拉紧」按钮不放，待标线进入心仪段位再松手')}` +
              (allowLive ? '<b>活扣</b>：表面严实，日后一拉就散；<br>' : '') +
              '<b>死结</b>：从此祸福与共，再也解不开。<br>' +
              `<br>张力落在<b>黑色</b>顶端会崩断一根头发（青丝多扣 <b>2</b>），需回到此处重收。` +
              (note ? `<div class="read-note">${note}</div>` : ''), names.tighten);
        };
        updateSlip();

        const holdBtn = btn(isJie ? '按住抽线' : '按住拉紧', () => {}, 'tighten-btn');
        holdBtn.tabIndex = -1;
        el.appendChild(holdBtn);

        let tension = 0, holding = false, doneFlag = false, raf = 0, lastT = 0;
        const renderBar = t => {
          const ratio = t / 100, fh = barH * ratio;
          fillBar.setAttribute('y', barY + barH - fh);
          fillBar.setAttribute('height', fh);
          marker.setAttribute('transform', `translate(0,${barY + barH - fh})`);
          const sc = 0.96 - ratio * 0.14;
          previewG.setAttribute('transform', `translate(${cx},${cy}) scale(${sc.toFixed(3)}) translate(${-cx},${-cy})`);
        };
        const snapBroken = () => {
          holding = false; tension = 0; renderBar(0); shake(); syncQingsi(2);
          E('path', { d: `M${cx - 50},${cy + 20} q45,35 90,10`, class: 'fallen' }, workG);
          updateSlip('用力过猛，崩断了一根青丝（<b>青丝 -2</b>）！松一松劲重收。');
        };
        const tick = now => {
          if (!holding || doneFlag) return;
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          tension = Math.min(100, tension + dt * 56);
          renderBar(tension);
          if (tension >= 100) { snapBroken(); return; }
          raf = requestAnimationFrame(tick);
        };
        const startHold = e => {
          if (doneFlag || holding) return;
          if (e.type === 'keydown' && e.key !== ' ') return;
          if (e.type === 'keydown') { e.preventDefault(); e.stopPropagation(); }
          holding = true; lastT = performance.now(); raf = requestAnimationFrame(tick);
        };
        const endHold = e => {
          if (!holding || doneFlag) return;
          if (e.type === 'keyup' && e.key !== ' ') return;
          if (e.type === 'keyup') { e.preventDefault(); e.stopPropagation(); }
          holding = false; cancelAnimationFrame(raf);
          if (tension >= deadHi) { snapBroken(); return; }
          if (tension < (allowLive ? liveLo : deadLo)) {
            tension = 0; renderBar(0);
            updateSlip('松手太早，力道还没吃进去——再按住拉久些。');
            return;
          }
          doneFlag = true; cleanup();
          finalMode = (allowLive && tension < liveHi) ? 'live' : 'dead';
          if (typeof Sfx !== 'undefined') Sfx.play('click');
          holdBtn.remove();
          setTimeout(() => runStage('seal'), 350);
        };
        const cleanup = () => {
          cancelAnimationFrame(raf);
          holdBtn.removeEventListener('mousedown', startHold);
          removeEventListener('mouseup', endHold);
          removeEventListener('keydown', startHold, true);
          removeEventListener('keyup', endHold, true);
        };
        holdBtn.addEventListener('mousedown', startHold);
        addEventListener('mouseup', endHold);
        addEventListener('keydown', startHold, true);
        addEventListener('keyup', endHold, true);
      }

      // ④ 封结 / 散结
      function seal() {
        workG.innerHTML = '';
        const modeTxt = isJie ? '已散' : (finalMode === 'live' ? '活扣' : '死结');
        const sealY = cy - 52;
        if (isJie) {
          const openG = E('g', { class: 'knot-unwound-svg' }, workG);
          const pL = `M${cx - 180},${sealY - 125} C${cx - 60},${sealY - 40} ${cx - 190},${sealY + 75} ${cx - 85},${sealY + 165}`;
          const pR = `M${cx + 180},${sealY - 125} C${cx + 60},${sealY - 40} ${cx + 190},${sealY + 75} ${cx + 85},${sealY + 165}`;
          [hc1, hc2].forEach((c, idx) => {
            const p = idx === 0 ? pL : pR;
            E('path', { d: p, fill: 'none', stroke: c.edge, 'stroke-width': 13, 'stroke-linecap': 'round' }, openG);
            E('path', { d: p, fill: 'none', stroke: c.stroke, 'stroke-width': 9, 'stroke-linecap': 'round' }, openG);
            E('path', { d: p, fill: 'none', stroke: c.hi, 'stroke-width': 2.2, 'stroke-linecap': 'round', opacity: .5 }, openG);
          });
          if (window.gsap) gsap.fromTo(openG, { opacity: .35, scale: .92, transformOrigin: `${cx}px ${sealY}px` }, { opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' });
        } else {
          const resG = drawWovenKnot(workG, doneLoops, 1.14, 0.45, sealY);
          if (window.gsap) gsap.fromTo(resG, { opacity: .4, scale: .92, transformOrigin: `${cx}px ${sealY}px` }, { opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' });
        }
        Decor.star(workG, cx - 210, sealY - 165, 18);
        Decor.star(workG, cx + 215, sealY + 150, 14, 'star4', 'var(--ink)');
        E('circle', { cx, cy: sealY, r: 268, class: 'orbit wine-line dashed' }, workG);

        const cap = document.createElement('div');
        cap.className = 'knot-seal-cap';
        cap.innerHTML = `<img src="assets/ui/parts/star_red.png" alt=""><span>${isJie ? '旧结已散' : `${cfg.name}·${modeTxt}`}</span>`;
        el.appendChild(cap);

        slip(isJie
          ? `结已拆解：<b>旧结已散</b><br><br>` +
            `顺着旧纹抽丝剥茧，两缕系死的青丝终于各松一端，不再牵绊。<br><br>` +
            `<div class="read-cost">逆绕 <b>${doneLoops}</b> 圈　滑脱 <b>${slips}</b> 次　青丝 <b>-${qingsiCost}</b></div>`
          : `结已成：<b>${cfg.name} · ${modeTxt}</b><br><br>` +
            `${finalMode === 'live' ? '表面严丝合缝，内里却藏着活口——只要指尖一扯，便能各奔前程。' : '千回百转已然绞死，自此两缕青丝同归一体，再难解开。'}<br><br>` +
            `<div class="read-cost">共绕 <b>${doneLoops}</b> 圈　滑脱 <b>${slips}</b> 次　青丝 <b>-${qingsiCost}</b></div>`, names.seal);

        el.appendChild(btn('收好', () => {
          cap.remove(); close();
          done({ mode: finalMode, loops: doneLoops, slips, qingsiCost });
        }));
      }

      runStage('merge');
    });
  }
  return { divine, comb, knot };
})();
