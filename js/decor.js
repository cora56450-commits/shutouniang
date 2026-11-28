// 平面图形层与细线层：全部用 SVG 代码生成，矢量、可动、可换色。
// 支持两种模式：
// - quiet（默认，日常对话）：至多一条极淡的细星轨，画面干净
// - poster（标题、菜单、人物、星盘、存读档、剧本 { decor: 'poster' }）：完整灰阶+酒红海报图形层
const NS = 'http://www.w3.org/2000/svg';
const Decor = (() => {
  const STAR = 'M0,-48 C4,-8 8,-4 48,0 C8,4 4,8 0,48 C-4,8 -8,4 -48,0 C-8,-4 -4,-8 0,-48Z';
  const HAIRPIN = 'M0,0 L420,-6 L424,0 L420,6 Z M-40,0 a40,40 0 1,0 80,0 a40,40 0 1,0 -80,0';
  const COMB = 'M0,0 h260 a20,20 0 0 1 20,20 v30 h-300 v-30 a20,20 0 0 1 20,-20Z';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  let rnd;
  const seeded = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;

  function star(p, x, y, r, cls = 'star4', fill) {
    // 直径大于 128px 时使用 SVG 矢量路径，防止 PNG 位图放大发虚；<=128px 用切片星标图
    if (r * 2 > 128) {
      const g = el('g', { transform: `translate(${x},${y}) scale(${r / 48})` }, p);
      const s = el('path', { d: STAR, class: cls }, g);
      if (fill) s.setAttribute('style', `fill:${fill}`);
      return g;
    }
    const img = fill === 'var(--ink)' || fill === '#1b1a1c' ? 'star_black.png'
      : (fill === '#fff' || fill === 'white') ? 'star_white.png' : 'star_red.png';
    const g = el('g', { transform: `translate(${x},${y})` }, p);
    el('image', { href: `assets/ui/parts/${img}`, x: -r, y: -r, width: r * 2, height: r * 2, class: cls }, g);
    return g;
  }
  function hexBand(p, y, h, x0, maxW) {
    // 卦爻带：占画面宽度 70%（或指定 maxW），按 hexband.png (671×90) 原比例平铺，不拉伸变形
    const bandW = maxW || Math.round(1920 * 0.7);
    if (x0 == null) x0 = Math.round((1920 - bandW) / 2);
    const clipId = 'hx_' + Math.round(y) + '_' + Math.round(x0);
    const defs = el('defs', {}, p);
    const cp = el('clipPath', { id: clipId }, defs);
    el('rect', { x: x0, y, width: bandW, height: h }, cp);
    const g = el('g', { opacity: '0.88', 'clip-path': `url(#${clipId})` }, p);
    el('rect', { x: x0, y, width: bandW, height: h, fill: 'rgba(243,241,238,.86)' }, g);
    const ih = Math.max(24, h - 8), tw = Math.round(ih * 671 / 90);
    for (let tx = x0 + 6; tx < x0 + bandW; tx += tw + 8) {
      el('image', { href: 'assets/ui/parts/hexband.png', x: tx, y: y + 4, width: tw, height: ih, preserveAspectRatio: 'xMidYMid meet' }, g);
    }
  }
  function ringText(p, cx, cy, r, text) {
    const g = el('g', { class: 'spin', style: 'animation-duration:90s' }, p);
    el('circle', { cx, cy, r: r - 14, class: 'orbit' }, g);
    const chars = [...text], n = chars.length;
    // 沿圆逐字切向均分排布：任意缩放与任意旋转角度下均保持单字独立、末字不落单且字距均匀
    chars.forEach((ch, i) => {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), rot = a * 180 / Math.PI + 90;
      const t = el('text', {
        class: 'ring-text',
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(1)})`,
      }, g);
      t.textContent = ch;
    });
  }
  function orbit(p, cx, cy, rx, ry, rot, cls = 'orbit', dots = 2) {
    el('ellipse', { cx, cy, rx, ry, transform: `rotate(${rot} ${cx} ${cy})`, class: cls }, p);
    for (let i = 0; i < dots; i++) {
      const t = rnd() * Math.PI * 2, a = rot * Math.PI / 180;
      const x = rx * Math.cos(t), y = ry * Math.sin(t);
      el('circle', { cx: cx + x * Math.cos(a) - y * Math.sin(a), cy: cy + x * Math.sin(a) + y * Math.cos(a), r: 4 + rnd() * 5, class: 'dot' }, p);
    }
  }

  // 主背景渲染：opt.mode === 'quiet' | 'poster'；opt.titleLayout 避开右侧标题与菜单区
  function render(back, front, opt = {}) {
    back.innerHTML = ''; front.innerHTML = '';
    rnd = seeded(opt.seed || 7);
    const mode = opt.mode || 'quiet';
    if (mode === 'quiet') {
      // 安静模式：只留一条极淡的细星轨
      orbit(back, 960, 500, 1180, 250, -8, 'orbit quiet-orbit', 0);
      return;
    }

    const dense = opt.dense !== false;
    const isTitle = !!opt.titleLayout;
    // 巨大酒红四角星（标题页放左侧留白区并略左移，避免与右侧标题/菜单叠压）
    star(back, isTitle ? 570 : (opt.bigStarX ?? 1180), 470, isTitle ? 405 : 420);
    star(back, 330, 690, 70, 'star4', 'var(--ink)');
    star(back, isTitle ? 1160 : 1690, isTitle ? 220 : 260, 46, 'star4', '#fff');
    star(back, isTitle ? 1020 : 1540, 150, 22);
    star(back, 560, 220, 16, 'star4', 'var(--ink)');
    if (dense) {
      // 喜鹊、发簪、梳子剪影（已按第 42 项去掉红头发剪影 sil_hair.png；控制缩放 <= 1.6x 避免位图放大发虚）
      const magpies = isTitle
        ? [[270, 420, .82, 8], [450, 250, .88, -10], [1000, 380, .92, 10], [560, 690, .58, -18]]
        : [[275, 420, .78, 6], [430, 285, .88, -8], [1500, 560, 1.0, 10], [640, 640, .6, -18]];
      magpies.forEach(([x, y, s, r]) => {
        el('image', { href: 'assets/ui/parts/sil_magpie.png', x: -99, y: -108, width: 198, height: 216, transform: `translate(${x},${y}) rotate(${r}) scale(${s})`, opacity: .94 }, back);
      });
      el('image', { href: 'assets/ui/parts/sil_hairpin.png', x: 0, y: -110, width: 390, height: 215, transform: isTitle ? 'translate(810,820) rotate(-8)' : 'translate(1350,790) rotate(-12)', opacity: .92 }, back);
      el('image', { href: 'assets/ui/parts/sil_comb.png', x: 0, y: 0, width: 180, height: 170, transform: isTitle ? 'translate(295,745) rotate(-12)' : 'translate(1545,325) rotate(14)', opacity: .94 }, back);
    }
    // 卦爻带（标题页靠中左摆，避开左侧竖排碎句和右侧书法 Logo）
    hexBand(back, 560, 66, isTitle ? 140 : null, isTitle ? 1160 : null);
    // 星轨：横穿全屏
    orbit(back, 960, 520, 1150, 260, -8, 'orbit', 3);
    orbit(back, 980, 560, 900, 420, 14, 'orbit dashed', 2);
    orbit(back, 700, 380, 620, 180, -22, 'orbit', 2);
    orbit(back, 1300, 640, 700, 300, 26, 'orbit light', 1);
    // 左上：沿圆排字（非标题页稍微右移避开左上竖排 HUD 日期）
    ringText(back, isTitle ? 200 : 265, 195, 128, '✦天垂象·见吉凶·圣人象之✦发有旋·旋有星·星有归处');
    // 竖排碎句（夹紧右缘与底缘，即便镜头推近缩放也不裁出 1920×1080 舞台）
    const vt = el('text', { x: isTitle ? 96 : 1810, y: isTitle ? 660 : 640, class: 'vtext' }, back);
    vt.textContent = opt.verse || '一缕青丝　一宿星';
    if (typeof vt.getBBox === 'function') {
      const bb = vt.getBBox();
      if (bb.width > 0) {
        let nx = parseFloat(vt.getAttribute('x')), ny = parseFloat(vt.getAttribute('y'));
        if (bb.x + bb.width > 1864) nx -= (bb.x + bb.width - 1864);
        if (bb.x < 36) nx += (36 - bb.x);
        if (bb.y + bb.height > 1036) ny -= (bb.y + bb.height - 1036);
        vt.setAttribute('x', Math.round(nx));
        vt.setAttribute('y', Math.round(Math.max(60, ny)));
      }
    }
    // 前景：一条细轨和两颗小星压在立绘上，制造层叠
    orbit(front, 1100, 560, 760, 140, -6, 'orbit', 1);
    star(front, isTitle ? 1080 : 1420, 180, 26);
    star(front, 900, 860, 12, 'star4', '#fff');
  }
  return { render, star, el, hexBand, ringText, orbit, STAR };
})();
