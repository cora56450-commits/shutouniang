// 各个覆盖界面：标题、菜单、存读档、记录、人物、手札、星盘、设置
const Screens = (() => {
  const E = Decor.el;
  const ALL = ['title', 'naming', 'menu', 'save', 'log', 'chars', 'gallery', 'notes', 'chat', 'map', 'settings'];
  const ENDINGS = ['恒', '解', '明夷', '复', '同人', '坎', '大过', '遁'];
  const CG_CATALOG = [
    { file: 'cg_00_lantern.jpg', title: '上元夜抚顶', sub: '序章 · 「发有旋，旋有星」' },
    { file: 'cg_01_lufu.jpg', title: '随师父入卢府', sub: '第一日 · 卢夫人落梳' },
    { file: 'cg_02_corridor.jpg', title: '回廊重逢', sub: '第二夜 · 崔璇' },
    { file: 'cg_03_readwhorl.jpg', title: '第一次读旋', sub: '第四日 · 翼宿现' },
    { file: 'cg_04_knot.jpg', title: '同心结', sub: '第六日 · 卢九娘' },
    { file: 'cg_05_wedding_star.jpg', title: '东宫出阁 · 客星现', sub: '第七日 · 章末' },
    { file: 'cg_06_zheng_summon.jpg', title: '贵妃宣召', sub: '第二章 · 未解锁' },
    { file: 'cg_07_night_visit.jpg', title: '夜访深宫', sub: '第二章 · 未解锁' },
    { file: 'cg_08_mars.jpg', title: '荧惑守心', sub: '第二章 · 未解锁' },
    { file: 'cg_09_eclipse_knot.jpg', title: '蚀月之结', sub: '第三章 · 未解锁' },
    { file: 'cg_10_meet_yinzhao.jpg', title: '重逢七殿下', sub: '第三章 · 未解锁' },
    { file: 'cg_11_search.jpg', title: '密室寻踪', sub: '第三章 · 未解锁' },
    { file: 'cg_12_slips.jpg', title: '司天旧笺', sub: '第三章 · 未解锁' },
    { file: 'cg_13_emptypalace.jpg', title: '空殿风起', sub: '第四章 · 未解锁' },
    { file: 'cg_14_choice.jpg', title: '抉择之际', sub: '第四章 · 未解锁' },
    { file: 'cg_15_venus.jpg', title: '太白昼现', sub: '第四章 · 未解锁' },
    { file: 'cg_16_stargaze.jpg', title: '天璇与天玑', sub: '第三章 · 崔璇缘 30' },
    { file: 'cg_17_touch.jpg', title: '抚顶相许', sub: '第四章 · 崔璇缘 50' },
    { file: 'cg_18_redstring.jpg', title: '红绳明远', sub: '第四章 · 殷照缘 25' },
    { file: 'cg_19_caught.jpg', title: '你要拿去做什么', sub: '第四章 · 殷照缘 40' },
    { file: 'cg_20_end_heng.jpg', title: '结局 · 恒', sub: '双结同命 · 恒卦' },
    { file: 'cg_21_end_mingyi.jpg', title: '结局 · 明夷', sub: '光明入地 · 明夷卦' },
    { file: 'cg_22_end_fu.jpg', title: '结局 · 复', sub: '一阳来复 · 复卦' },
  ];
  const sfx = n => { if (typeof Sfx !== 'undefined') Sfx.play(n); };
  const scr = n => document.getElementById('screen-' + n);
  let currentBack = null;
  function setBack(fn) { currentBack = fn || null; }
  function hideAll() { ALL.forEach(n => scr(n).classList.add('hidden')); currentBack = null; }
  function goBack() {
    const modal = document.querySelector('.gallery-modal');
    if (modal) { sfx('click'); modal.remove(); return true; }
    const onTitle = !scr('title').classList.contains('hidden');
    const anySub = ALL.some(n => n !== 'title' && !scr(n).classList.contains('hidden'));
    if (!onTitle && anySub && currentBack) {
      const fn = currentBack;
      sfx('click');
      fn();
      return true;
    }
    return false;
  }
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FULL_STAR = 'polygon(50% -120%,62% 38%,220% 50%,62% 62%,50% 220%,38% 62%,-120% 50%,38% 38%)';
  const ZERO_STAR = 'polygon(50% 50%,50% 50%,50% 50%,50% 50%,50% 50%,50% 50%,50% 50%,50% 50%)';
  function wipe(fn) {
    const w = $('#wipe');
    if (window.gsap && !reduced()) {
      gsap.killTweensOf(w);
      gsap.timeline()
        .fromTo(w, { clipPath: ZERO_STAR }, { clipPath: FULL_STAR, duration: 0.36, ease: 'power3.inOut' })
        .call(() => fn())
        .to(w, { clipPath: ZERO_STAR, duration: 0.36, delay: 0.05, ease: 'power3.out' });
      return;
    }
    w.classList.add('on');
    setTimeout(() => { fn(); w.classList.remove('on'); }, 460);
  }
  function toast(t) {
    const e = $('#toast');
    e.style.display = '';
    e.textContent = t;
    e.classList.add('show');
    clearTimeout(e._t);
    e._t = setTimeout(() => { e.classList.remove('show'); }, 1800);
  }
  function backBtn(el, fn) {
    currentBack = fn;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'back';
    b.innerHTML = `<img class="back-star" src="assets/ui/parts/star_red.png" alt="">返回`;
    b.onclick = e => { e.stopPropagation(); sfx('click'); fn(); };
    el.appendChild(b);
  }
  function svgFull(el) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 1920 1080'); s.setAttribute('class', 'full'); el.appendChild(s); return s; }
  function bgBackdrop(el, img, cls = 'scr-bg') {
    const d = document.createElement('div'); d.className = cls;
    d.style.backgroundImage = `url(assets/bg/${img})`;
    el.appendChild(d);
  }
  function magpie(p, x, y, scale, rot, opacity = 0.25) {
    return E('image', {
      href: 'assets/ui/parts/sil_magpie.png',
      x: -110, y: -120, width: 220, height: 240,
      transform: `translate(${x},${y}) rotate(${rot}) scale(${scale})`,
      opacity,
    }, p);
  }

  function title() {
    Engine.stopAuto(); Engine.clearOverlays?.(); hideAll(); document.body.classList.remove('choosing');
    $('#hud')?.classList.add('hidden');
    $('#dialogue').classList.add('hidden'); $('#char-layer').innerHTML = ''; $('#char-layer').classList.remove('choices-open');
    const chBox = $('#choices'); chBox.innerHTML = ''; chBox.classList.remove('open', 'over-cg');
    const cg = $('#cg-layer'); if (cg) { cg.classList.remove('show'); cg.style.backgroundImage = ''; cg.style.opacity = ''; }
    const ts = $('#toast'); if (ts) { clearTimeout(ts._t); ts.classList.remove('show'); ts.textContent = ''; ts.style.display = 'none'; }
    $('#daycard-mini').textContent = ''; $('#stats-mini').innerHTML = '';
    $('#bg-img').style.backgroundImage = ''; $('#bg-img').classList.remove('has-image'); $('#bg-layer').classList.remove('has-image');
    Engine.applyStageMode('poster');
    Decor.render($('#decor'), $('#decor-front'), { mode: 'poster', titleLayout: true, seed: 3, verse: '发有旋　旋有星' });
    const el = scr('title'); el.innerHTML = ''; el.classList.remove('hidden');
    el.insertAdjacentHTML('beforeend', `<div class="title-name">标题待定</div><div class="title-sub">Working Title · 唐风宫廷解谜</div>`);
    const m = document.createElement('div'); m.className = 'title-menu';
    const items = [['开始', () => wipe(() => naming(title))]];
    if (Engine.hasSave()) items.push(['继续', () => wipe(() => { hideAll(); Engine.loadSlot(Engine.lastSlot()); })]);
    items.push(['读档', () => save('load', title)], ['星盘', () => map(title)], ['设置', () => settings(title)]);
    items.forEach(([t, f]) => {
      const b = document.createElement('button'); b.textContent = t;
      b.onmouseenter = () => sfx('hover');
      b.onclick = e => { e.stopPropagation(); sfx('click'); f(); };
      m.appendChild(b);
    });
    el.appendChild(m);
  }

  // 开局主角设定页（「命格笺」：海报模式 + 背影剪影 + 竖幅宣纸三栏 + 十二时辰圆盘，固定命宫「空宫」）
  function naming(back = title) {
    hideAll();
    const el = scr('naming'); el.innerHTML = ''; el.classList.remove('hidden');
    bgBackdrop(el, 'lantern_street.jpg', 'scr-bg profile-band divine-band');
    el.insertAdjacentHTML('beforeend', `<div class="divine-veil naming-veil" aria-hidden="true"></div>
      <h2 class="split-h2">命<b>格</b></h2><div class="script-title vert">Destiny Slip</div>`);
    backBtn(el, back);

    const s = svgFull(el);
    Decor.star(s, 540, 495, 385, 'star4', 'rgba(155,27,48,.16)');
    Decor.star(s, 300, 250, 16, 'star4', 'var(--ink)');
    Decor.star(s, 1740, 190, 18, 'star4', '#9b1b30');
    E('ellipse', { cx: 880, cy: 500, rx: 780, ry: 280, transform: 'rotate(-8 880 500)', class: 'orbit wine-line' }, s);
    E('ellipse', { cx: 1020, cy: 520, rx: 640, ry: 370, transform: 'rotate(14 1020 520)', class: 'orbit dashed' }, s);
    Decor.hexBand(s, 965, 62, 288);

    // 左半区：只画背影的梳头娘剪影（低髻、桃木梳、黑布发囊）
    const silG = E('g', { class: 'naming-sil', transform: 'translate(350,150)' }, s);
    // 广袖襦裙背影、双袖自然垂落、颈背微露
    E('path', { d: 'M186,192 Q210,180 234,192 L294,234 Q326,306 336,446 L292,456 L278,350 L296,760 L124,760 L142,350 L128,456 L84,446 Q94,306 126,234 Z', fill: '#1c1b1e', stroke: 'rgba(255,255,255,.22)', 'stroke-width': 1.5 }, silG);
    E('path', { d: 'M172,175 Q210,192 248,175 L252,216 Q210,230 168,216 Z', fill: '#2a282c' }, silG);
    // 背影长发轮廓与低垂挽髻（绝不露脸）
    E('path', { d: 'M152,116 C152,46 268,46 268,116 C268,154 246,182 210,190 C174,182 152,154 152,116 Z', fill: '#171618', stroke: 'rgba(255,255,255,.18)', 'stroke-width': 1.2 }, silG);
    E('path', { d: 'M148,144 Q138,176 154,196 M272,144 Q282,176 266,196', fill: 'none', stroke: '#171618', 'stroke-width': 4, 'stroke-linecap': 'round' }, silG);
    E('ellipse', { cx: 210, cy: 176, rx: 34, ry: 21, fill: '#121113', stroke: 'rgba(255,255,255,.24)', 'stroke-width': 1.4 }, silG);
    // 桃木梳（斜插低髻上缘，温润木色齿梳微露）
    const combG = E('g', { transform: 'translate(228,154) rotate(22)' }, silG);
    E('path', { d: 'M-26,0 A26,18 0 0,1 26,0 L26,6 L-26,6 Z', fill: '#b88356', stroke: '#f3e5d0', 'stroke-width': 1 }, combG);
    [-20, -14, -8, -2, 4, 10, 16, 22].forEach(tx => E('line', { x1: tx, y1: 6, x2: tx, y2: 18, stroke: '#b88356', 'stroke-width': 1.6 }, combG));
    // 腰际红丝绦与黑布发囊
    E('path', { d: 'M140,382 Q210,398 280,382', fill: 'none', stroke: 'var(--wine)', 'stroke-width': 3.5 }, silG);
    E('rect', { x: 244, y: 386, width: 32, height: 46, rx: 4, fill: '#121114', stroke: 'var(--wine)', 'stroke-width': 1.6 }, silG);
    E('line', { x1: 260, y1: 432, x2: 260, y2: 470, stroke: 'var(--wine)', 'stroke-width': 2 }, silG);

    const SHICHEN = [
      { k: '子', desc: '此命生于子夜，心细而静，宜辨微丝。' },
      { k: '丑', desc: '此命逢夜尽，耐得长寒，手稳不颤。' },
      { k: '寅', desc: '此命值晓色将开，最先看见微星坠落。' },
      { k: '卯', desc: '此命迎晨露而起，丝缕明晰，不欺暗室。' },
      { k: '辰', desc: '此命当云起之时，行止有度，能持大局。' },
      { k: '巳', desc: '此命映日光渐盛，风声难掩其明。' },
      { k: '午', desc: '此命正日中之象，外亮内隐，难测深浅。' },
      { k: '未', desc: '此命承午后余温，情重而念深。' },
      { k: '申', desc: '此命入暮风初动，手轻却系得住旧缘。' },
      { k: '酉', desc: '此命落日衔山际，偏能于晦暗处识星。' },
      { k: '戌', desc: '此命逢掌灯之时，红丝一点，照夜不熄。' },
      { k: '亥', desc: '此命合万籁俱寂，独听指间一声清响。' },
    ];
    let curShichen = '不记得', nickTouched = false, composingName = false, composingNick = false;

    // 右半区：竖幅宣纸笺（scroll_v） + 十二时辰圆盘 + 纸签落笔
    el.insertAdjacentHTML('beforeend', `
      <div class="naming-scroll">
        <div class="naming-scroll-inner">
          <div class="nm-col nm-col-name">
            <div class="nm-lbl"><img src="assets/ui/parts/star_red.png" alt="">名</div>
            <input id="nm-name" class="nm-input" type="text" maxlength="6" placeholder="青禾" autocomplete="off">
            <button type="button" id="nm-rand" class="nm-rand"><img src="assets/ui/parts/star_red.png" alt="">随机</button>
            <div class="nm-preview" id="nm-preview">梳头娘子　青禾</div>
          </div>
          <div class="nm-col nm-col-nick">
            <div class="nm-lbl">小名</div>
            <input id="nm-nick" class="nm-input" type="text" maxlength="6" placeholder="阿禾" autocomplete="off">
            <div class="nm-sub-hint">熟人称呼</div>
          </div>
          <div class="nm-col nm-col-fate">
            <div class="nm-lbl">生辰</div>
            <div class="nm-shichen" id="nm-shichen">不记得</div>
            <div class="nm-zhu" id="nm-zhu">此命无历可稽，全凭一双巧手。</div>
            <div class="nm-palace"><span>命宫</span><b>空宫</b></div>
          </div>
        </div>
        <img class="nm-seal" src="assets/ui/parts/seal.png" alt="">
      </div>
      <div class="shichen-dial" id="nm-dial">
        <svg class="dial-svg" viewBox="0 0 380 380">
          <circle cx="190" cy="190" r="168" class="orbit"/>
          <circle cx="190" cy="190" r="126" class="orbit dashed"/>
          <circle cx="190" cy="190" r="64" class="orbit wine-line"/>
          <g id="dial-hand" transform="translate(190,190) rotate(0)">
            <line x1="0" y1="0" x2="0" y2="-112" stroke="var(--wine)" stroke-width="1.8" opacity=".65"/>
            <polygon points="0,-120 4,-106 0,-110 -4,-106" fill="var(--wine)"/>
          </g>
        </svg>
        <button type="button" class="dial-center on" data-sc="不记得">不记得</button>
      </div>
      <button type="button" class="mini-btn paper-tag nm-go" id="nm-go">
        <img class="tag-hover-star" src="assets/ui/parts/star_red.png" alt="">
        <span class="paper-tag-bg" aria-hidden="true"></span>
        <span class="paper-tag-txt">落笔</span>
      </button>
    `);

    const cleanHan = v => String(v || '').replace(/\s+/g, '').replace(/[^\u4e00-\u9fff\u3400-\u4dbf]/g, '').slice(0, 3);
    const nameIn = el.querySelector('#nm-name'), nickIn = el.querySelector('#nm-nick');
    const prevEl = el.querySelector('#nm-preview'), scEl = el.querySelector('#nm-shichen'), zhuEl = el.querySelector('#nm-zhu');
    const dial = el.querySelector('#nm-dial'), dialHand = el.querySelector('#dial-hand'), centerBtn = dial.querySelector('.dial-center');

    const updatePreview = () => {
      const n = cleanHan(nameIn.value);
      prevEl.textContent = `梳头娘子　${n || '〇〇'}`;
      if (!nickTouched) nickIn.placeholder = n ? ('阿' + n.slice(-1)) : '阿姐';
    };
    const pool = (typeof PLAYER_NAMES !== 'undefined' && PLAYER_NAMES.length) ? PLAYER_NAMES : ['青禾', '蘅', '知微'];
    nameIn.value = '';
    updatePreview();

    nameIn.addEventListener('compositionstart', () => { composingName = true; });
    nameIn.addEventListener('compositionend', () => { composingName = false; nameIn.value = cleanHan(nameIn.value); updatePreview(); });
    nameIn.addEventListener('input', () => { if (!composingName) nameIn.value = cleanHan(nameIn.value); updatePreview(); });

    nickIn.addEventListener('compositionstart', () => { composingNick = true; });
    nickIn.addEventListener('compositionend', () => { composingNick = false; nickIn.value = cleanHan(nickIn.value); nickTouched = !!nickIn.value; });
    nickIn.addEventListener('input', () => { if (!composingNick) nickIn.value = cleanHan(nickIn.value); nickTouched = !!nickIn.value; });

    el.querySelector('#nm-rand').onclick = e => {
      e.stopPropagation(); sfx('click');
      const cur = cleanHan(nameIn.value);
      const cand = pool.filter(x => x !== cur);
      const pick = cand.length ? cand[Math.floor(Math.random() * cand.length)] : pool[0];
      nameIn.value = pick;
      if (!nickTouched) nickIn.value = '';
      updatePreview();
    };

    const setShichen = (k, desc, deg) => {
      curShichen = k;
      scEl.textContent = k === '不记得' ? '不记得' : (k + '时');
      zhuEl.textContent = desc;
      dialHand.setAttribute('transform', `translate(190,190) rotate(${deg || 0})`);
      dialHand.style.opacity = k === '不记得' ? '0.25' : '0.95';
      dial.querySelectorAll('.dial-item,.dial-center').forEach(b => b.classList.toggle('on', b.dataset.sc === k));
    };
    dialHand.style.opacity = '0.25';
    centerBtn.onclick = e => { e.stopPropagation(); sfx('click'); setShichen('不记得', '此命无历可稽，全凭一双巧手。', 0); };

    SHICHEN.forEach((sc, idx) => {
      const deg = idx * 30, rad = (deg - 90) * Math.PI / 180;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'dial-item'; b.dataset.sc = sc.k; b.textContent = sc.k;
      b.style.left = Math.round(190 + 146 * Math.cos(rad)) + 'px';
      b.style.top = Math.round(190 + 146 * Math.sin(rad)) + 'px';
      b.onclick = e => { e.stopPropagation(); sfx('click'); setShichen(sc.k, sc.desc, deg); };
      dial.appendChild(b);
    });

    el.querySelector('#nm-go').onclick = e => {
      e.stopPropagation();
      const name = cleanHan(nameIn.value);
      nameIn.value = name;
      if (!name) {
        sfx('hover');
        const box = el.querySelector('.naming-scroll');
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
        toast('名字总要有一个');
        nameIn.focus();
        return;
      }
      const nick = cleanHan(nickIn.value) || ('阿' + name.slice(-1));
      sfx('click');
      wipe(() => { hideAll(); Engine.newGame({ name, nick, shichen: curShichen }); });
    };
    el.onclick = e => e.stopPropagation();
  }

  // 菜单：大四角星擦入，菜单项排在星图圆环上（含「手札」）
  function menu() {
    Engine.stopAuto(); sfx('menu');
    wipe(() => {
      hideAll();  // 从子界面返回时先收起子界面，否则子界面会盖在菜单上
      const el = scr('menu'); el.innerHTML = ''; el.classList.remove('hidden');
      currentBack = close;
      bgBackdrop(el, 'corridor_rain.jpg', 'scr-bg dark');
      const s = svgFull(el), cx = 960, cy = 515, R = 330;
      E('circle', { cx, cy, r: R, class: 'orbit light' }, s);
      E('circle', { cx, cy, r: R + 32, class: 'orbit light dashed' }, s);
      E('ellipse', { cx, cy, rx: 780, ry: 170, transform: `rotate(-14 ${cx} ${cy})`, class: 'orbit light dashed' }, s);
      magpie(s, 450, 210, .85, -14, 0.22);
      magpie(s, 390, 350, .62, -10, 0.16);
      Decor.star(s, cx, cy, 128);
      const items = [
        ['存档', () => save('save', menu)],
        ['读档', () => save('load', menu)],
        ['记录', () => log(menu)],
        ['人物', () => chars(menu)],
        ['画卷', () => gallery(menu)],
        ['手札', () => notes(menu)],
        ['星盘', () => map(menu)],
        ['设置', () => settings(menu)],
        ['标题', () => wipe(title)],
        ['返回', close],
      ];
      items.forEach(([t, f], k) => {
        const a = -Math.PI / 2 + k * Math.PI * 2 / items.length, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        const g = E('g', { class: 'menu-item' }, s);
        Decor.star(g, x, y, 14);
        const tx = E('text', { x: x + (Math.cos(a) >= -0.01 ? 34 : -34), y: y + 12, 'text-anchor': Math.abs(Math.cos(a)) < .1 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end') }, g);
        if (Math.abs(Math.cos(a)) < .1) { tx.setAttribute('x', x); tx.setAttribute('y', y + (Math.sin(a) < 0 ? -30 : 54)); }
        tx.textContent = t;
        E('circle', { cx: x, cy: y, r: 58, fill: 'transparent' }, g);
        g.addEventListener('mouseenter', () => sfx('hover'));
        g.addEventListener('click', e => { e.stopPropagation(); sfx('click'); f(); });
      });
    });
  }
  function close() { wipe(() => hideAll()); }

  // 存读档：参考 Gemini 08_save.jpg —— 轨道斜穿全屏 + 竖向卦笺卡（带场景灰阶缩略图与酒红框）
  function save(mode, back) {
    hideAll(); const el = scr('save'); el.innerHTML = ''; el.classList.remove('hidden');
    bgBackdrop(el, 'corridor_rain.jpg', 'scr-bg light-band');
    const titleStr = mode === 'save' ? '存档' : '读档';
    el.insertAdjacentHTML('beforeend', `<h2 class="split-h2">${titleStr[0]}<b>${titleStr[1]}</b></h2><div class="script-title vert">${mode === 'save' ? 'Save' : 'Load'}</div>`);
    backBtn(el, back);
    const s = svgFull(el), saves = Engine.saves();
    // 多重交错轨道
    [0, 12, -16, 24].forEach((rot, k) => E('ellipse', { cx: 1020, cy: 520, rx: 760 - k * 90, ry: 270 + k * 45, transform: `rotate(${rot} 1020 520)`, class: 'orbit' + (k % 2 ? ' wine-line' : '') }, s));
    E('ellipse', { cx: 920, cy: 500, rx: 360, ry: 310, class: 'orbit' }, s);
    Decor.hexBand(s, 965, 62, 288);

    const pos = [[410, 460], [665, 420], [920, 380], [1175, 340], [1430, 300], [1685, 260]];
    const layer = document.createElement('div'); layer.className = 'save-layer'; el.appendChild(layer);
    pos.forEach(([x, y], k) => {
      const n = k + 1, d = saves[n];
      // 轨道上的星
      if (d) Decor.star(s, x, y - 34, 24);
      else {
        const g = E('g', { transform: `translate(${x},${y - 34}) scale(0.45)` }, s);
        E('path', { d: Decor.STAR, fill: 'none', stroke: 'var(--char)', 'stroke-width': 2.5 }, g);
      }
      const card = document.createElement('div');
      card.className = 'save-card' + (d ? ' filled' : '');
      card.style.left = (x - 102) + 'px'; card.style.top = y + 'px';
      const ts = d ? new Date(d.time).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).replace('/', '.') : '';
      const thumb = d && d.bg ? `<div class="save-thumb" style="background-image:url(assets/bg/${d.bg})"></div>` : (d ? '<div class="save-thumb plain"></div>' : '<div class="save-empty">空</div>');
      card.innerHTML = d
        ? `<div class="save-no">卦笺 ${String(n).padStart(2, '0')}</div><div class="save-ch">${d.chapter}</div>${thumb}<div class="save-who">${d.player?.name ? `梳头娘 ${d.player.name}` : '梳头娘 无名'}</div><div class="save-time">${ts}</div>`
        : `<div class="save-no">卦笺 ${String(n).padStart(2, '0')}</div>${thumb}`;
      card.onmouseenter = () => sfx('hover');
      card.onclick = e => {
        e.stopPropagation(); sfx('click');
        if (mode === 'save') { Engine.saveSlot(n); toast('已存入卦笺 ' + n); save(mode, back); }
        else if (d) { wipe(() => { hideAll(); Engine.loadSlot(n); }); }
      };
      layer.appendChild(card);
    });
  }

  function log(back) {
    hideAll(); const el = scr('log'); el.innerHTML = ''; el.classList.remove('hidden');
    el.insertAdjacentHTML('beforeend', '<h2>记录</h2><div class="script-title">Log</div>');
    backBtn(el, back);
    const list = document.createElement('div'); list.className = 'log-list';
    (Engine.state()?.log || []).forEach(l => list.insertAdjacentHTML('beforeend', `<div class="log-item">${l.name ? `<b>${l.name}</b>` : ''}${l.text}</div>`));
    el.appendChild(list); list.scrollTop = list.scrollHeight;
  }

  // 人物（命格笺）：参考 Gemini 06_profile.jpg —— 竖排大字 + 竖排花体英文 + 判词填在发簪剪影里 + 缘值轨道
  // 只显示已经登场过的人物（防剧透）：看过登场卡，或缘值动过
  function metChars() {
    const st = Engine.state() || {}, seen = st.introsShown || {}, vars = st.vars || {};
    const all = Object.keys(CHARACTERS).filter(k => !CHARACTERS[k].hidden);
    const met = all.filter(k => seen[k] || (CHARACTERS[k].bond && (vars[CHARACTERS[k].bond] || 0) !== 0));
    return met.length ? met : ['hepo'];
  }
  function chars(back, id) {
    const met = metChars();
    if (!id || !met.includes(id)) id = met.includes('cuixuan') ? 'cuixuan' : met[0];
    hideAll(); const el = scr('chars'); el.innerHTML = ''; el.classList.remove('hidden');
    bgBackdrop(el, 'corridor_rain.jpg', 'scr-bg profile-band');
    const c = CHARACTERS[id], v = Engine.state()?.vars?.[c.bond] ?? 0;
    const s = svgFull(el);
    // 身后巨大酒红四角星
    Decor.star(s, 790, 450, 400);
    // 缘值轨道：绕过人物与右侧发簪的细线椭圆
    const cx = 920, cy = 490, rx = 560, ry = 350;
    E('ellipse', { cx, cy, rx, ry, transform: `rotate(-14 ${cx} ${cy})`, class: 'orbit wine-line' }, s);
    E('ellipse', { cx: 880, cy: 540, rx: 460, ry: 270, transform: `rotate(12 880 540)`, class: 'orbit' }, s);
    const t = -Math.PI * 0.35 + Math.min(100, v) / 100 * Math.PI * 1.65;
    const rot = -14 * Math.PI / 180;
    const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    const dx = cx + ex * Math.cos(rot) - ey * Math.sin(rot);
    const dy = cy + ex * Math.sin(rot) + ey * Math.cos(rot);
    E('circle', { cx: dx, cy: dy, r: 10, class: 'dot' }, s);
    const lbl = E('text', { x: dx + 18, y: dy - 12, style: 'font-size:20px;fill:var(--wine);letter-spacing:3px;font-weight:600' }, s); lbl.textContent = '缘 ' + v;

    // 右侧对角酒红发簪剪影，把「判词」填进发簪里
    const pinG = E('g', { transform: 'translate(1730,220) rotate(18)' }, s);
    E('path', { d: 'M-22,20 C-58,-18 -40,-76 0,-78 C40,-76 58,-18 22,20 L26,560 L6,580 L0,560 L-6,580 L-26,560 Z', fill: 'var(--wine)' }, pinG);
    E('circle', { cx: -28, cy: -36, r: 22, fill: 'var(--wine)' }, pinG);
    E('circle', { cx: 28, cy: -36, r: 22, fill: 'var(--wine)' }, pinG);
    const verseChars = [...(c.verse || '')];
    verseChars.forEach((ch, idx) => {
      const vt = E('text', { x: 0, y: 38 + idx * 32, 'text-anchor': 'middle', style: 'font-size:22px;fill:rgba(255,255,255,.92);letter-spacing:2px' }, pinG);
      vt.textContent = ch;
    });

    // 底部卦爻带
    Decor.hexBand(s, 965, 62, 620);

    const spriteFile = (id === 'lujiuniang' && (Engine.state()?.vars?.lu_married >= 1) && c.sprites.donggong) ? c.sprites.donggong : c.sprites.default;
    el.insertAdjacentHTML('beforeend', `
      <h2 class="profile-name">${c.name}</h2>
      <div class="script-title profile-en">${c.en}</div>
      <img class="profile-img" src="assets/chars/${spriteFile}" onerror="this.style.opacity=0">
      <div class="profile-info">
        <div class="ptitle">${c.title}</div>
        <div class="pbio">${c.info}</div>
        <button class="profile-talk">与${c.pronoun || '他'}说话</button>
      </div>`);
    el.querySelector('.profile-talk').onclick = e => { e.stopPropagation(); sfx('click'); Chat.open(id, () => chars(back, id)); };

    const tabs = document.createElement('div'); tabs.className = 'char-tabs pill-tabs';
    metChars().forEach(k => {
      const b = document.createElement('button'); b.textContent = CHARACTERS[k].name;
      if (k === id) b.className = 'on';
      b.onclick = e => { e.stopPropagation(); sfx('click'); chars(back, k); };
      tabs.appendChild(b);
    });
    el.appendChild(tabs); backBtn(el, back);
  }

  // 手札：海报模式，含「行规 / 卦谱 / 星盘」三页
  function notes(back, tab = 'rules') {
    hideAll(); const el = scr('notes'); el.innerHTML = ''; el.classList.remove('hidden');
    bgBackdrop(el, 'archive_day.jpg', 'scr-bg light-band');
    const s = svgFull(el);
    Decor.star(s, 360, 500, 320, 'star4', 'rgba(155,27,48,.12)');
    E('ellipse', { cx: 1120, cy: 520, rx: 720, ry: 340, transform: 'rotate(-8 1120 520)', class: 'orbit' }, s);
    Decor.hexBand(s, 965, 62, 288);

    el.insertAdjacentHTML('beforeend', `<h2 class="split-h2">手<b>札</b></h2><div class="script-title vert">Notes</div>`);
    backBtn(el, back);

    const tabs = document.createElement('div'); tabs.className = 'notes-tabs pill-tabs';
    const nv = Engine.state()?.vars || {};
    const ntabs = [['rules', '行规'], ['guas', '卦谱'], ['stars', '星盘']];
    if (nv.miyu >= 1) ntabs.push(['miyu', '密语']);
    ntabs.forEach(([k, lbl]) => {
      const b = document.createElement('button'); b.textContent = lbl;
      if (k === tab) b.className = 'on';
      b.onclick = e => { e.stopPropagation(); sfx('click'); notes(back, k); };
      tabs.appendChild(b);
    });
    el.appendChild(tabs);

    const body = document.createElement('div'); body.className = 'notes-body';
    const st = Engine.state();
    if (tab === 'rules') {
      const v = st?.vars || {};
      body.innerHTML = `
        <div class="note-card"><div class="note-idx">一</div><div class="note-main"><h3>落发不留宅</h3>
          <p>梳下来的头发，一根不许留在主家。当着人面烧了，或者依主家嘱托红纸封还。私藏贵人头发，在宫里是死罪。</p></div></div>
        <div class="note-card"><div class="note-idx">二</div><div class="note-main"><h3>读旋折青丝</h3>
          <p>发有旋，旋有星。读一次星，折一截自己的青丝；认错了宿名，折得更狠。青丝尽时，不可再执梳。</p></div></div>
        <div class="note-card"><div class="note-idx">三</div><div class="note-main"><h3>顺旋与密语</h3>
          <p>顺着发旋往外梳，慢过星位方能显星；逆旋扯痛了人，外头风声便涨一分。宫中步摇偏寸、同心结死活，皆是递出宫墙的密语。</p></div></div>
        ${st ? `<div class="note-stat"><img class="note-stat-star" src="assets/ui/parts/star_red.png" alt="">本周目状况：青丝 <b>${v.qingsi}</b>　·　风声 <b>${v.fengsheng}</b>　·　发囊 <b>${v.luofa}</b>　·　声名 <b>${v.shengming}</b></div>` : ''}
      `;
    } else if (tab === 'guas') {
      const guas = st?.guas || [];
      if (!guas.length) {
        body.innerHTML = '<div class="note-empty">本周目尚未起卦。</div>';
      } else {
        body.innerHTML = `<div class="note-grid">${guas.map((g, i) => {
          const txt = (typeof GUA_TEXT !== 'undefined' && GUA_TEXT[g.gua]) || '（卦辞待补）';
          return `<div class="note-gua">
            <div class="ng-no">第 ${i + 1} 卦</div>
            <div class="ng-name">${g.gua}<span>${g.upper}上${g.lower}下${g.bian && g.bian !== g.gua ? ` · 变${g.bian}` : ''}</span></div>
            <div class="ng-txt">${txt}</div>
          </div>`;
        }).join('')}</div>`;
      }
    } else if (tab === 'miyu') {
      const v = st?.vars || {};
      const rows = [
        { hair: '峨髻', pos: '右前', pin: '金簪一支', dian: '—', yao: '无', after: '当日午后，正殿批下了拖了半月的军饷。' },
        { hair: '惊鹄髻', pos: '左后', pin: '银簪两支', dian: '墨点', yao: '有', after: '两日后暮时，掖庭管旧档的女史被内侍省带走。' },
      ];
      if (v.miyu_s2) rows.push({ hair: '半翻髻', pos: '右后', pin: '玉簪一支', dian: '翠钿', yao: '无', after: '（还没看到后果）' });
      const hints = [];
      if (v.miyu_s1_shen) hints.push('沈司饰说漏的半句：惊鹄 = 有人在盯；左后 = 暮时；两支 = 两日后。');
      if (v.miyu_guess) hints.push('你的猜测：右后 = 夜里？一支 = 明日？玉 = 暂缓？');
      body.innerHTML = `
        <div class="note-card"><div class="note-idx">密</div><div class="note-main"><h3>贵人点的发式</h3>
          <p>一个头 = 发髻（谁）＋ 簪位与支数（何时）＋ 簪材（何事）＋ 花钿（轻重）＋ 步摇（要不要回话）。同一样东西对上三次，就能确认。</p></div></div>
        <div class="note-grid">${rows.map((r, i) => `<div class="note-gua">
          <div class="ng-no">样本 ${i + 1}</div>
          <div class="ng-name">${r.hair}<span>${r.pos} · ${r.pin} · ${r.dian} · 步摇${r.yao}</span></div>
          <div class="ng-txt">之后：${r.after}</div></div>`).join('')}</div>
        ${hints.length ? `<div class="note-stat"><img class="note-stat-star" src="assets/ui/parts/star_red.png" alt=""><span>${hints.join('<br>')}</span></div>` : ''}`;
    } else {
      const readStars = st?.stars || [];
      if (!readStars.length) {
        body.innerHTML = '<div class="note-empty">本周目尚未读出任何发旋星宿。</div>';
      } else {
        body.innerHTML = `<div class="note-grid">${readStars.map(name => {
          const x = XINGXIU.get(name);
          if (!x) return '';
          const lines = x.edges.map(([a, b]) => `<line x1="${x.fig[a][0]}" y1="${x.fig[a][1]}" x2="${x.fig[b][0]}" y2="${x.fig[b][1]}"/>`).join('');
          const pts = x.fig.map(([px, py]) => `<circle cx="${px}" cy="${py}" r="0.09"/>`).join('');
          return `<div class="note-star">
            <svg viewBox="-1.15 -1.15 2.3 2.3">${lines}${pts}</svg>
            <div>
              <div class="ns-name">${x.name}<span>${x.sx}</span></div>
              <div class="ns-txt">${x.note}</div>
            </div>
          </div>`;
        }).join('')}</div>`;
      }
    }
    el.appendChild(body);
  }

  // 星盘：参考 Gemini 07_starmap.jpg —— 二十八宿刻度环 + 喜鹊剪影 + 中心白星 + 八结局酒红星点
  function map(back) {
    hideAll(); const el = scr('map'); el.innerHTML = ''; el.classList.remove('hidden');
    el.style.background = '#131214';
    bgBackdrop(el, 'observatory_night.jpg', 'scr-bg dark');
    el.insertAdjacentHTML('beforeend', '<h2 class="split-h2 light">星<b>盘</b></h2><div class="script-title vert" style="color:var(--wine)">Star Chart</div>');
    backBtn(el, back);
    const s = svgFull(el), cx = 1020, cy = 540, got = Engine.endings();

    // 淡喜鹊剪影穿行于星环之间
    magpie(s, 720, 260, .75, -18, 'rgba(155,27,48,.22)');
    magpie(s, 1340, 740, .82, 14, 'rgba(155,27,48,.20)');
    magpie(s, 810, 700, .58, -12, 'rgba(155,27,48,.18)');

    // 同心圆 + 二十八宿刻度环 + 斜向酒红星轨
    [450, 390, 330, 240, 150].forEach((r, k) => E('circle', { cx, cy, r, class: 'orbit light' + (k === 2 ? ' dashed' : '') }, s));
    for (let k = 0; k < 28; k++) {
      const a = -Math.PI / 2 - (k - 24) * Math.PI * 2 / 28;
      E('line', { x1: cx + 330 * Math.cos(a), y1: cy + 330 * Math.sin(a), x2: cx + 390 * Math.cos(a), y2: cy + 390 * Math.sin(a), stroke: '#fff', opacity: k % 7 === 3 ? .55 : .25 }, s);
      if (typeof XINGXIU !== 'undefined' && XINGXIU.list[k]) {
        const tx = E('text', { x: cx + 360 * Math.cos(a), y: cy + 360 * Math.sin(a) + 5, 'text-anchor': 'middle', style: 'font-size:13px;fill:rgba(255,255,255,.42)' }, s);
        tx.textContent = XINGXIU.list[k].short;
      }
    }
    E('ellipse', { cx, cy, rx: 860, ry: 210, transform: `rotate(-14 ${cx} ${cy})`, class: 'orbit wine-line' }, s);
    E('ellipse', { cx, cy, rx: 740, ry: 170, transform: `rotate(18 ${cx} ${cy})`, class: 'orbit wine-line dashed' }, s);
    Decor.star(s, cx, cy, 64, 'star4', '#fff');

    ENDINGS.forEach((n, k) => {
      const a = -Math.PI / 2 + k * Math.PI / 4, x = cx + 450 * Math.cos(a), y = cy + 450 * Math.sin(a), on = got.includes(n);
      if (on) {
        Decor.star(s, x, y, 42);
      } else {
        E('circle', { cx: x, cy: y, r: 22, fill: '#131214', stroke: '#fff', 'stroke-width': 1.5, opacity: .7 }, s);
        E('circle', { cx: x, cy: y, r: 16, fill: 'none', stroke: '#fff', 'stroke-width': 1, opacity: .35 }, s);
      }
      const dist = n.length > 1 ? 66 : 54;
      const tx = E('text', { x: x + dist * Math.cos(a), y: y + dist * Math.sin(a) + 12, 'text-anchor': 'middle', style: `font-size:34px;letter-spacing:4px;fill:${on ? '#e0566b' : 'rgba(255,255,255,.72)'}` }, s); tx.textContent = n;
    });
  }

  function settings(back) {
    hideAll(); const el = scr('settings'); el.innerHTML = ''; el.classList.remove('hidden');
    el.insertAdjacentHTML('beforeend', '<h2>设置</h2><div class="script-title">Settings</div>');
    backBtn(el, back);
    const st = Engine.settings, api = Chat.getConfig();
    el.insertAdjacentHTML('beforeend', `<div class="settings-box">
      <label>文字速度<input type="range" min="10" max="100" value="${st.textSpeed}" id="set-ts"></label>
      <label>自动间隔<input type="range" min="400" max="4000" step="100" value="${st.autoDelay}" id="set-ad"></label>
      <label>音效音量<input type="range" min="0" max="100" value="${st.sfxVolume ?? 70}" id="set-vol"></label>
      <label>跳过登场卡<input type="checkbox" id="set-skip-intro" ${st.skipIntros ? 'checked' : ''}></label>
      <label>跳过教学提示<input type="checkbox" id="set-skip-tips" ${st.skipTips ? 'checked' : ''}></label>
      <div class="settings-sec">自由对话 · 默认 DeepSeek，Key 只存在你自己的浏览器里，请求直接发给服务商</div>
      <label>接口地址<input type="text" id="set-api-url" placeholder="https://api.deepseek.com"></label>
      <label>模型名称<input type="text" id="set-api-model" placeholder="deepseek-chat"></label>
      <label>API Key<span class="key-wrap"><input type="password" id="set-api-key" placeholder="sk-...（留空则使用占位对话）"><button type="button" id="set-key-eye">显隐</button><button type="button" id="set-api-test">测试连接</button></span></label>
      <div class="settings-test-msg" id="set-api-msg"></div>
      <label>清除星盘记录<button id="set-clear" style="font-size:24px;color:var(--wine)">清除</button></label></div>`);
    el.querySelector('#set-ts').oninput = e => { st.textSpeed = +e.target.value; Engine.store('settings', st); };
    el.querySelector('#set-ad').oninput = e => { st.autoDelay = +e.target.value; Engine.store('settings', st); };
    el.querySelector('#set-vol').oninput = e => { st.sfxVolume = +e.target.value; Engine.store('settings', st); };
    el.querySelector('#set-skip-intro').onchange = e => { st.skipIntros = !!e.target.checked; Engine.store('settings', st); };
    el.querySelector('#set-skip-tips').onchange = e => { st.skipTips = !!e.target.checked; Engine.store('settings', st); };
    const u = el.querySelector('#set-api-url'), md = el.querySelector('#set-api-model'), ky = el.querySelector('#set-api-key');
    const testBtn = el.querySelector('#set-api-test'), testMsg = el.querySelector('#set-api-msg');
    u.value = api.baseUrl; md.value = api.model; ky.value = api.apiKey;
    u.onchange = () => { Chat.saveConfig({ baseUrl: u.value.trim() || Chat.DEFAULT_CFG.baseUrl }); toast('接口地址已保存'); };
    md.onchange = () => { Chat.saveConfig({ model: md.value.trim() || Chat.DEFAULT_CFG.model }); toast('模型名称已保存'); };
    ky.onchange = () => { Chat.saveConfig({ apiKey: ky.value.trim() }); toast(ky.value.trim() ? 'API Key 已存至本地' : '已清空 API Key'); };
    el.querySelector('#set-key-eye').onclick = e => { e.stopPropagation(); ky.type = ky.type === 'password' ? 'text' : 'password'; };
    testBtn.onclick = async e => {
      e.stopPropagation(); sfx('click');
      const cfg = {
        baseUrl: u.value.trim() || Chat.DEFAULT_CFG.baseUrl,
        model: md.value.trim() || Chat.DEFAULT_CFG.model,
        apiKey: ky.value.trim(),
      };
      Chat.saveConfig(cfg);
      if (!cfg.apiKey) { testMsg.className = 'settings-test-msg err'; testMsg.textContent = '请先填写 API Key'; return; }
      testBtn.disabled = true; testMsg.className = 'settings-test-msg'; testMsg.textContent = '测试中…';
      try {
        const res = await Chat.testConnection(cfg);
        testMsg.className = 'settings-test-msg ok';
        testMsg.textContent = `已接通 · ${res.model}`;
      } catch (err) {
        testMsg.className = 'settings-test-msg err';
        testMsg.textContent = err.message || '连接失败';
      } finally {
        testBtn.disabled = false;
      }
    };
    el.querySelector('#set-clear').onclick = e => { e.stopPropagation(); sfx('click'); Engine.store('endings', []); toast('已清除'); };
    el.onclick = e => e.stopPropagation();
  }
  // 画卷（CG 图鉴，封面风格：12 格一页 + 四角星左右翻页箭头 + 竖排页码）
  let galNav = null, galKeyReady = false;
  function gallery(back, page = 0) {
    hideAll(); const el = scr('gallery'); el.innerHTML = ''; el.classList.remove('hidden');
    bgBackdrop(el, 'corridor_rain.jpg', 'scr-bg light-band');
    el.insertAdjacentHTML('beforeend', `<h2 class="split-h2">画<b>卷</b></h2><div class="script-title vert">Gallery</div>`);
    backBtn(el, back);
    const s = svgFull(el);
    E('ellipse', { cx: 1020, cy: 520, rx: 760, ry: 270, transform: 'rotate(-8 1020 520)', class: 'orbit wine-line' }, s);
    Decor.hexBand(s, 965, 62, 288);

    const PER = 12, pages = Math.max(1, Math.ceil(CG_CATALOG.length / PER));
    const p = Math.max(0, Math.min(pages - 1, page));
    const CN = '一二三四五六七八九十';
    galNav = { back, p, pages };

    const pgEl = document.createElement('div');
    pgEl.className = 'gallery-page';
    pgEl.setAttribute('aria-label', `画卷第${CN[p] || (p + 1)}页`);
    pgEl.innerHTML = `<img class="gp-star" src="assets/ui/parts/star_red.png" alt=""><span class="gp-cur">${CN[p] || (p + 1)}</span><span class="gp-sep">／</span><span class="gp-tot">${CN[pages - 1] || pages}</span><span class="gp-unit">卷</span>`;
    el.appendChild(pgEl);

    const navBtn = (dir, disabled, targetPage) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `gallery-nav gallery-${dir}`;
      b.disabled = disabled;
      b.setAttribute('aria-label', dir === 'prev' ? '上一页画卷' : '下一页画卷');
      b.innerHTML = `<svg class="gn-star" viewBox="-54 -54 108 108" aria-hidden="true"><path d="${Decor.STAR}"/></svg><span class="gn-arrow">${dir === 'prev' ? '‹' : '›'}</span><span class="gn-lbl">${dir === 'prev' ? '上页' : '下页'}</span>`;
      if (!disabled) b.onclick = e => { e.stopPropagation(); sfx('click'); gallery(back, targetPage); };
      return b;
    };
    el.appendChild(navBtn('prev', p === 0, p - 1));
    el.appendChild(navBtn('next', p >= pages - 1, p + 1));

    const got = Engine.cgs();
    const grid = document.createElement('div');
    grid.className = 'gallery-grid';
    CG_CATALOG.slice(p * PER, (p + 1) * PER).forEach(item => {
      const unlocked = got.includes(item.file);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'gallery-card' + (unlocked ? ' unlocked' : '');
      card.innerHTML = unlocked
        ? `<div class="gallery-thumb" style="background-image:url(assets/cg/${item.file})"></div>
           <div class="gallery-cap"><b>${item.title}</b><span>${item.sub}</span></div>`
        : `<div class="gallery-thumb locked" style="background-image:url(assets/cg/${item.file})"><span>？</span></div>
           <div class="gallery-cap"><b>？？？</b><span>${item.sub}</span></div>`;
      if (unlocked) {
        card.onclick = e => {
          e.stopPropagation(); sfx('click');
          const modal = document.createElement('div');
          modal.className = 'gallery-modal';
          modal.innerHTML = `<img src="assets/cg/${item.file}" alt="${item.title}"><div class="gallery-modal-cap">${item.title} · ${item.sub}</div>`;
          modal.onclick = ev => { ev.stopPropagation(); modal.remove(); };
          el.appendChild(modal);
        };
      }
      grid.appendChild(card);
    });
    el.appendChild(grid);

    let wheelLock = 0;
    el.onwheel = e => {
      if (el.querySelector('.gallery-modal')) return;
      const now = Date.now();
      if (now - wheelLock < 260) return;
      if (e.deltaY > 18 && p < pages - 1) { wheelLock = now; sfx('click'); gallery(back, p + 1); }
      else if (e.deltaY < -18 && p > 0) { wheelLock = now; sfx('click'); gallery(back, p - 1); }
    };
    if (!galKeyReady) {
      galKeyReady = true;
      window.addEventListener('keydown', e => {
        const sc = scr('gallery');
        if (!galNav || sc.classList.contains('hidden') || sc.querySelector('.gallery-modal')) return;
        if ((e.key === 'ArrowRight' || e.key === 'PageDown') && galNav.p < galNav.pages - 1) {
          e.preventDefault(); sfx('click'); gallery(galNav.back, galNav.p + 1);
        } else if ((e.key === 'ArrowLeft' || e.key === 'PageUp') && galNav.p > 0) {
          e.preventDefault(); sfx('click'); gallery(galNav.back, galNav.p - 1);
        }
      });
    }
    el.onclick = e => e.stopPropagation();
  }
  return { title, menu, save, log, chars, gallery, notes, map, settings, toast, hideAll, wipe, goBack, setBack };
})();
