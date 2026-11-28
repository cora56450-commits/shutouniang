// 剧情引擎：读取 SCRIPT，处理台词、立绘、选项、数值、存读档
const $ = s => document.querySelector(s);
const Engine = (() => {
  const DEFAULT_VARS = { qingsi: 100, fengsheng: 0, shengming: 30, yinqian: 20, luofa: 0, xingpan: 0, yuan_cuixuan: 0, yuan_yinzhao: 0, yuan_lu: 0, yuan_zheng: 0, yuan_shen: 0, yuan_hepo: 0 };
  const settings = Object.assign({ textSpeed: 35, autoDelay: 1600, sfxVolume: 70, skipIntros: false, skipTips: false }, load('settings') || {});
  const RUMORS = [[30, '城南又有人家丢了头发'], [60, '听说有个梳头娘，梳过的新妇都和顺']];
  let S = null;            // 当前状态
  let typing = null, fullText = '', auto = false, skip = false, autoTimer = null, waitingChoice = false, decorTimer = null, cardTl = null;
  let rumorQueue = [], rumorShowing = false, rumorTimer = null;
  let overlayCleanups = [];
  const rAF2 = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sfx = n => { if (!skip && typeof Sfx !== 'undefined') Sfx.play(n); };

  function load(k) { try { return JSON.parse(localStorage.getItem('stn_' + k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem('stn_' + k, JSON.stringify(v)); } catch (e) {} }

  function clearOverlays() {
    while (overlayCleanups.length) {
      try { overlayCleanups.pop()(); } catch (e) {}
    }
    if (cardTl) { cardTl.kill(); cardTl = null; }
    if (window.gsap) gsap.killTweensOf(['#card', '#tip-card', '#intro-card', '#map-select', '#rumor', '#camera', '#bg-layer']);
    ['#card', '#tip-card', '#intro-card', '#map-select', '#rumor'].forEach(sel => {
      const n = $(sel);
      if (n) { n.classList.add('hidden'); n.innerHTML = ''; n.style.opacity = ''; n.style.transform = ''; }
    });
    const mini = $('#minigame');
    if (mini) { mini.classList.add('hidden'); mini.innerHTML = ''; mini.className = 'mini hidden'; }
    clearTimeout(rumorTimer); rumorQueue = []; rumorShowing = false;
  }

  function newGame(player) {
    clearOverlays();
    if (typeof Screens !== 'undefined') Screens.hideAll();
    $('#hud')?.classList.remove('hidden');
    $('#dialogue')?.classList.add('hidden');
    stopAuto(); waitingChoice = false; document.body.classList.remove('choosing');
    $('#choices').innerHTML = ''; $('#choices').classList.remove('open', 'over-cg');
    $('#char-layer')?.classList.remove('choices-open');
    const pName = player?.name?.trim();
    const pNick = player?.nick?.trim() || (pName ? '阿' + pName.slice(-1) : '');
    S = {
      i: 0, vars: { ...DEFAULT_VARS },
      player: { name: pName || '无名', nick: pNick, shichen: player?.shichen || '不记得' },
      stage: {}, bg: null, cg: null, verse: '', decor: 'quiet', zoom: 1, log: [], guas: [], stars: [],
      introsShown: {}, tipsShown: {}, rumors: {}, chapter: SCRIPT.chapter,
    };
    restoreVisuals(); step();
  }
  const labels = {};
  SCRIPT.lines.forEach((l, i) => { if (l.label) labels[l.label] = i; });

  function cond(expr) {
    const m = expr.match(/^(\w+)\s*(>=|<=|>|<|==|!=)\s*(-?\d+)$/); if (!m) return false;
    const v = S.vars[m[1]] ?? 0, n = +m[3];
    return { '>=': v >= n, '<=': v <= n, '>': v > n, '<': v < n, '==': v == n, '!=': v != n }[m[2]];
  }
  function nextRumor() {
    if (rumorShowing || !rumorQueue.length) return;
    const text = rumorQueue.shift(), el = $('#rumor');
    if (!el) return;
    rumorShowing = true;
    el.innerHTML = `<div class="rumor-head">京中传闻</div><div class="rumor-body">${text}</div>`;
    el.classList.remove('hidden');
    clearTimeout(rumorTimer);
    if (window.gsap && !reduced()) {
      gsap.killTweensOf(el);
      gsap.fromTo(el, { x: 460, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
      rumorTimer = setTimeout(() => {
        gsap.to(el, { x: 460, opacity: 0, duration: 0.36, ease: 'power2.in', onComplete: () => {
          el.classList.add('hidden'); rumorShowing = false; nextRumor();
        } });
      }, 3000);
    } else {
      el.classList.add('show');
      rumorTimer = setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => { el.classList.add('hidden'); rumorShowing = false; nextRumor(); }, 350);
      }, 3000);
    }
  }
  function checkRumors() {
    if (!S) return;
    S.rumors = S.rumors || {};
    const f = S.vars.fengsheng || 0;
    RUMORS.forEach(([th, msg]) => {
      if (f >= th && !S.rumors[th]) { S.rumors[th] = true; rumorQueue.push(msg); }
    });
    nextRumor();
  }
  function applySet(set) {
    for (const k in set) {
      S.vars[k] = (S.vars[k] ?? 0) + set[k];
      if (k === 'qingsi') S.vars[k] = Math.max(0, Math.min(100, S.vars[k]));
      if (k === 'fengsheng') S.vars[k] = Math.max(0, Math.min(100, S.vars[k]));
    }
    updateHUD();
    if ('fengsheng' in set) checkRumors();
  }
  // 台词里的 {gua} {upper} {lower} {upperInfo} {lowerInfo} {name} {nick} {变量名} 会被替换
  function fill(t) {
    if (t == null) return '';
    const g = S?.gua || {}, pl = S?.player;
    const map = {
      gua: g.gua, upper: g.upper, lower: g.lower, bian: g.bian,
      upperInfo: TRIGRAM_INFO[g.upper],
      lowerInfo: (typeof TRIGRAM_VIRTUE !== 'undefined' && TRIGRAM_VIRTUE[g.lower]) || TRIGRAM_INFO[g.lower],
      name: (pl && pl.name && pl.name !== '无名') ? pl.name : (pl?.name || '你'),
      nick: (pl && pl.nick) ? pl.nick : '你',
    };
    return String(t).replace(/\{(\w+)\}/g, (m, k) => map[k] ?? S?.vars?.[k] ?? m);
  }
  function updateHUD() {
    const q = S.vars.qingsi, f = S.vars.fengsheng;
    $('#qingsi-line').style.height = (q / 100 * 1080) + 'px';
    $('#qingsi-num').textContent = '青丝 ' + q;
    const fs = $('#fengsheng');
    fs.style.setProperty('--fs-speed', Math.max(1.2, 24 - f * 0.22) + 's');
    fs.style.setProperty('--fs-scale', 0.8 + f / 100 * 0.9);
    $('#fengsheng-num').textContent = '风声 ' + f;
    $('#daycard-mini').textContent = S.day || '';
    const stats = [['声名', S.vars.shengming], ['银钱', S.vars.yinqian], ['风声', f]];
    if (S.vars.luofa > 0) stats.push(['发囊', S.vars.luofa]);
    $('#stats-mini').innerHTML = stats
      .map(([k, v]) => `<span class="stat-item"><span class="stat-lbl">${k}</span> <b class="stat-num">${v}</b></span>`)
      .join('<span class="stat-sep">·</span>');
    $('#stage').style.setProperty('--fs-vignette', (f / 100 * 0.45).toFixed(2));
  }
  // 镜头推近（{ zoom: 1.08 } / { zoom: 1 }）与背景轻微反向视差（GSAP 时间轴 + reduced-motion 兜底）
  function setZoom(z) {
    S.zoom = z && z !== 1 ? +z : 1;
    const cam = $('#camera');
    if (!cam) return;
    if (window.gsap && !reduced()) {
      gsap.to(cam, { scale: S.zoom, duration: 0.75, ease: 'power3.out', overwrite: 'auto' });
    } else {
      cam.style.transform = S.zoom !== 1 ? `scale(${S.zoom})` : '';
    }
  }
  function updateParallax(pos) {
    const bg = $('#bg-layer');
    if (!bg) return;
    const dx = pos === 'right' ? -14 : pos === 'left' ? 14 : 0;
    if (window.gsap && !reduced()) {
      gsap.to(bg, { x: dx, scale: dx ? 1.03 : 1, duration: 0.72, ease: 'power3.out', overwrite: 'auto' });
    } else {
      bg.style.transform = dx ? `translateX(${dx}px) scale(1.03)` : '';
    }
  }
  // 视觉模式：quiet（安静模式，彩色背景+极简HUD） vs poster（海报模式，灰阶+酒红图形层）
  function applyStageMode(mode) {
    const st = $('#stage');
    st.classList.toggle('mode-poster', mode === 'poster');
    st.classList.toggle('mode-quiet', mode !== 'poster');
  }
  function renderDecorNow(mode, seed, verse) {
    Decor.render($('#decor'), $('#decor-front'), { mode, seed, verse });
  }
  function setDecor(mode, immediate = false) {
    const next = mode === 'poster' ? 'poster' : 'quiet';
    const prev = S.decor || 'quiet';
    S.decor = next;
    applyStageMode(next);
    const seed = (S.bg || 'x').length * 13 + 7;
    clearTimeout(decorTimer);
    if (immediate || prev === next) {
      $('#decor').classList.remove('decor-fading');
      $('#decor-front').classList.remove('decor-fading');
      renderDecorNow(next, seed, S.verse);
      return;
    }
    $('#decor').classList.add('decor-fading');
    $('#decor-front').classList.add('decor-fading');
    decorTimer = setTimeout(() => {
      renderDecorNow(next, seed, S.verse);
      rAF2(() => {
        $('#decor').classList.remove('decor-fading');
        $('#decor-front').classList.remove('decor-fading');
      });
    }, 280);
  }
  // 背景：quiet 下全彩；poster 下去色并由 #bg-tone 压成「上白 · 中间深灰带 · 下白」
  function setBg(bg, verse) {
    S.bg = bg; S.verse = verse || '';
    const img = $('#bg-img');
    if (bg) { img.style.backgroundImage = `url(assets/bg/${bg})`; img.classList.add('has-image'); }
    else { img.style.backgroundImage = ''; img.classList.remove('has-image'); }
    $('#bg-layer').classList.toggle('has-image', !!bg);
    renderDecorNow(S.decor || 'quiet', (bg || 'x').length * 13 + 7, verse);
  }

  // ───────── 立绘 ─────────
  // sprites 里的写法：
  //   'xxx.png'                         整张立绘（换衣服 → 整张交叉淡化）
  //   { face: 'xxx_face.png', base: 'default' }  脸部差分（叠在 base 那张立绘上，只淡入脸）
  function spriteDef(id, key) {
    const sp = CHARACTERS[id].sprites; let e = sp[key];
    if (e == null) { key = 'default'; e = sp.default; }
    if (typeof e === 'string') return { base: key, baseSrc: e, face: null };
    const bk = e.base || 'default'; return { base: bk, baseSrc: sp[bk], face: e.face || null };
  }
  const charEl = id => document.querySelector(`#char-layer .char[data-id="${id}"]`);
  function makeImg(f, cls) { const i = document.createElement('img'); i.className = cls; i.src = 'assets/chars/' + f; i.draggable = false; return i; }
  function addFace(w, f, fade) {
    const img = makeImg(f, 'char-face');
    img.onerror = () => { img.remove(); };
    if (fade) { img.classList.add('fading'); (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => rAF2(() => img.classList.remove('fading'))); }
    w.appendChild(img); return img;
  }
  function buildChar(id, c) {
    const d = spriteDef(id, c.sprite); if (!d.baseSrc) return null;
    const w = document.createElement('div');
    w.className = `char pos-${c.pos || 'right'}`; w.dataset.id = id; w.dataset.base = d.base;
    const b = makeImg(d.baseSrc, 'char-base');
    b.onerror = () => { w.classList.add('missing'); };
    w.appendChild(b);
    if (d.face) addFace(w, d.face, false);
    $('#char-layer').appendChild(w); return w;
  }
  function retire(w, ms = 450) { w.dataset.id += '__old'; w.classList.add('leave'); setTimeout(() => w.remove(), ms); }
  function clearAutoChars() {
    let changed = false;
    for (const id of Object.keys(S.stage)) {
      if (!S.stage[id]?._auto) continue;
      delete S.stage[id];
      const w = charEl(id); if (w) retire(w);
      changed = true;
    }
    if (changed) layoutChars();
  }
  // 换差分：同一张底图只淡入脸部补丁，绝不整张重载
  function changeSprite(id, key) {
    const w = charEl(id); if (!w) return;
    const d = spriteDef(id, key), old = [...w.querySelectorAll('.char-face')];
    const dropOld = () => old.forEach(o => { o.classList.add('fading'); setTimeout(() => o.remove(), 400); });
    if (d.base === w.dataset.base) {
      if (d.face) { addFace(w, d.face, true); setTimeout(dropOld, 380); } // 新脸盖严了再撤旧脸
      else dropOld();
    } else {
      const nw = buildChar(id, S.stage[id]); if (!nw) return;
      nw.classList.add('xfade'); rAF2(() => nw.classList.remove('xfade'));
      w.dataset.id += '__old'; setTimeout(() => w.remove(), 500);
    }
  }
  // 按当前在场人数自动计算站位：1人居中 50%，2人 30%/70%，3人 22%/50%/78%（多人在场时按剧本 pos 排左右序）
  const POS_ORDER = { left: 0, center: 1, right: 2 };
  function layoutChars() {
    const ids = Object.keys(S.stage);
    if (!ids.length) return;
    if (ids.length === 1) {
      const w = charEl(ids[0]);
      if (w) w.style.left = '50%';
      return;
    }
    const ordered = ids.slice().sort((a, b) => (POS_ORDER[S.stage[a].pos] ?? 1) - (POS_ORDER[S.stage[b].pos] ?? 1));
    const slots = ordered.length === 2 ? ['30%', '70%'] : ['22%', '50%', '78%'];
    ordered.forEach((id, idx) => {
      const w = charEl(id);
      if (w) w.style.left = slots[Math.min(idx, slots.length - 1)];
    });
  }
  function enterChar(id) {
    const c = S.stage[id], w = buildChar(id, c);
    layoutChars();
    if (w) { w.classList.add('enter'); rAF2(() => w.classList.remove('enter')); }
    updateParallax(c?.pos);
  }
  function renderChars() {
    $('#char-layer').innerHTML = '';
    let lastPos = null;
    for (const id in S.stage) { buildChar(id, S.stage[id]); lastPos = S.stage[id].pos; }
    layoutChars();
    updateParallax(lastPos);
  }
  function setCg(file, immediate = false) {
    S.cg = file || null;
    const el = $('#cg-layer');
    if (!el) return;
    if (file) {
      el.style.backgroundImage = `url(assets/cg/${file})`;
      el.classList.add('show');
      const got = load('cgs') || [];
      if (!got.includes(file)) { got.push(file); store('cgs', got); }
      if (!immediate && window.gsap && !reduced()) {
        gsap.killTweensOf(el);
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' });
      } else el.style.opacity = '1';
    } else {
      const done = () => { el.classList.remove('show'); el.style.backgroundImage = ''; el.style.opacity = ''; };
      if (!immediate && el.classList.contains('show') && window.gsap && !reduced()) {
        gsap.killTweensOf(el);
        gsap.to(el, { opacity: 0, duration: 0.35, ease: 'power2.out', onComplete: done });
      } else done();
    }
  }
  function restoreVisuals() { applyStageMode(S.decor || 'quiet'); setZoom(S.zoom || 1); setBg(S.bg, S.verse); setCg(S.cg, true); renderChars(); updateHUD(); }
  function highlight(id) {
    if (!id || id === 'player' || id === 'me') id = '';
    document.querySelectorAll('#char-layer .char').forEach(e => e.classList.toggle('dim', !!id && e.dataset.id !== id && Object.keys(S.stage).length > 1));
  }

  function canShowTip(tip, key) {
    if (!tip || settings.skipTips) return false;
    const k = key || tip.t || '';
    S.tipsShown = S.tipsShown || {};
    return !(k && S.tipsShown[k]);
  }
  function showTip(tip, onDone, key) {
    if (typeof onDone === 'string') { key = onDone; onDone = null; }
    if (!onDone) return new Promise(res => showTip(tip, res, key));
    if (!canShowTip(tip, key)) { onDone(); return; }
    const k = key || tip.t || '';
    S.tipsShown = S.tipsShown || {};
    if (k) S.tipsShown[k] = true;
    stopSkip(); sfx('page');
    const prevWait = waitingChoice; waitingChoice = true;
    const el = $('#tip-card');
    if (!el) { waitingChoice = prevWait; onDone(); return; }
    const tipTitle = fill(tip.t || ''), tipBody = fill(tip.b || '');
    el.innerHTML = `<div class="tip-band">
      <svg class="tip-band-svg" viewBox="0 0 1920 300" preserveAspectRatio="none"></svg>
      <div class="tip-band-inner">
        <div class="tip-title-col">
          <img class="tip-star" src="assets/ui/parts/star_red.png" alt="">
          <h3 class="tip-title${tipTitle.length >= 4 ? ' compact' : ''}">${tipTitle}</h3>
        </div>
        <div class="tip-body">${tipBody}</div>
        <div class="tip-cont">
          <img class="tip-star-sm" src="assets/ui/parts/star_red.png" alt="">
          <span>点击继续</span>
        </div>
      </div>
    </div>`;
    const bSvg = el.querySelector('.tip-band-svg');
    if (bSvg && typeof Decor !== 'undefined') {
      Decor.orbit(bSvg, 960, 150, 1020, 138, -6, 'orbit light', 2);
      Decor.orbit(bSvg, 980, 150, 740, 110, 8, 'orbit wine-line dashed', 1);
      Decor.star(bSvg, 1690, 68, 12);
    }
    el.classList.remove('hidden');
    const useGsap = window.gsap && !reduced();
    if (useGsap) {
      gsap.killTweensOf(el);
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: 'power2.out' });
      gsap.fromTo(el.querySelector('.tip-band'), { scaleY: 0.9, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.34, ease: 'power3.out' });
    }
    let closed = false, bindTimer = null;
    const onKey = e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') dismiss(e); };
    const abortTip = () => {
      closed = true;
      clearTimeout(bindTimer);
      removeEventListener('keydown', onKey, true);
      el.removeEventListener('click', dismiss);
    };
    const dismiss = e => {
      if (e) { e.preventDefault?.(); e.stopPropagation?.(); e.stopImmediatePropagation?.(); }
      if (closed) return;
      abortTip();
      const finish = () => { el.classList.add('hidden'); el.innerHTML = ''; el.style.opacity = ''; waitingChoice = prevWait; onDone(); };
      if (useGsap) gsap.to(el, { opacity: 0, duration: 0.18, ease: 'power2.out', onComplete: finish });
      else finish();
    };
    overlayCleanups.push(abortTip);
    bindTimer = setTimeout(() => { if (!closed) { el.addEventListener('click', dismiss); addEventListener('keydown', onKey, true); } }, 120);
  }

  function step() {
    if (waitingChoice) return;
    while (S.i < SCRIPT.lines.length) {
      const l = SCRIPT.lines[S.i++];
      if (l.label) continue;
      if (l.decor) { setDecor(l.decor); continue; }
      if ('zoom' in l) { setZoom(l.zoom); continue; }
      if ('bg' in l) { clearAutoChars(); setBg(l.bg, fill(l.verse)); continue; }
      if ('cg' in l) { if (l.cg) clearAutoChars(); setCg(l.cg); continue; }
      if (l.show) {
        const prev = S.stage[l.show], c = { sprite: l.sprite || 'default', pos: l.pos || (prev ? prev.pos : 'right') };
        S.stage[l.show] = c;
        const w = charEl(l.show);
        if (prev && w) {
          if (prev.pos !== c.pos) { w.className = w.className.replace(/pos-\w+/, 'pos-' + c.pos); layoutChars(); updateParallax(c.pos); }
          if (prev.sprite !== c.sprite) changeSprite(l.show, c.sprite);
        } else enterChar(l.show);
        continue;
      }
      if (l.hide) {
        delete S.stage[l.hide];
        const w = charEl(l.hide); if (w) retire(w);
        if (!Object.values(S.stage).some(c => c && !c._auto)) clearAutoChars();
        else layoutChars();
        const rem = Object.values(S.stage);
        updateParallax(rem.length ? rem[rem.length - 1].pos : null);
        continue;
      }
      if (l.set) { applySet(l.set); continue; }
      if (l.toast) { Screens.toast(l.toast); continue; }
      if (l.goto && !l.if) { S.i = labels[l.goto]; continue; }
      if (l.if) { if (cond(l.if)) S.i = labels[l.goto]; continue; }
      if (l.ending) { const e = load('endings') || []; if (!e.includes(l.ending)) { e.push(l.ending); store('endings', e); } Screens.toast('星盘 · 点亮「' + l.ending + '」'); continue; }
      if (l.end) { clearAutoChars(); stopAuto(); Screens.toast('试玩结束'); setTimeout(() => Screens.title(), 1200); return; }
      if (l.tip) { if (canShowTip(l.tip)) { showTip(l.tip, step); return; } continue; }
      if (l.intro) { showIntro(l.intro); return; }
      if (l.map) { clearAutoChars(); showMapSelect(l.map, l); return; }
      if (l.card) { clearAutoChars(); showCard(l); return; }
      if (l.mini) { clearAutoChars(); runMini(l); return; }
      if (l.choice) { showChoices(l.choice); return; }
      if ('text' in l) { say(l.say, fill(l.text)); return; }
    }
  }
  function say(who, text) {
    if (!S.cg && who && who !== 'player' && who !== 'me' && !S.stage[who] && CHARACTERS[who]?.hidden && CHARACTERS[who]?.sprites?.default) {
      S.stage[who] = { sprite: 'default', pos: 'left', _auto: true };
      enterChar(who);
    }
    const d = $('#dialogue'); d.classList.remove('hidden');
    const sp = $('#speaker');
    const name = (who === 'player' || who === 'me') ? (S.player?.name || '无名') : (who ? CHARACTERS[who].name : '');
    sp.classList.toggle('none', !name); $('#speaker-name').textContent = name;
    $('#text').classList.toggle('narration', !who);
    highlight(who);
    S.log.push({ name, text }); if (S.log.length > 200) S.log.shift();
    fullText = text; $('#next-mark').style.visibility = 'hidden';
    clearInterval(typing);
    sfx('page');
    if (skip || settings.textSpeed >= 100) { finishTyping(); return; }
    let n = 0; const el = $('#text'); el.textContent = '';
    typing = setInterval(() => { el.textContent = text.slice(0, ++n); if (n >= text.length) finishTyping(); }, 1000 / settings.textSpeed);
  }
  function finishTyping() {
    clearInterval(typing); typing = null; $('#text').textContent = fullText; $('#next-mark').style.visibility = 'visible';
    clearTimeout(autoTimer);
    if (skip) autoTimer = setTimeout(step, 60);
    else if (auto) autoTimer = setTimeout(step, settings.autoDelay + fullText.length * 40);
  }
  function advance() { if (waitingChoice) return; if (typing) finishTyping(); else { sfx('click'); step(); } }

  // 章节/日期卡：正中竖幅挂轴从上往下展开，主标题率先清晰显影，点击继续（GSAP 时间轴）
  // 挂轴主标题：「第X章 · 章名」拆成两列（右小左大），其余保持一列；都不折行
  function cardTitleHTML(t) {
    const m = String(t).match(/^(\S*章)\s*·\s*(.+)$/);
    return m ? `<span class="card-t-pre">${m[1]}</span><span class="card-t-main">${m[2]}</span>` : t;
  }
  // 单列仍比挂轴可用高度长时按比例缩小字号，避免一个字单独成列或出界
  function fitCardTitle(c) {
    const t = c.querySelector('.card-t'), box = c.querySelector('.scroll-inner');
    if (!t || !box) return;
    t.style.fontSize = '';
    const fit = () => {
      const avail = box.getBoundingClientRect().height, need = t.getBoundingClientRect().height;
      if (avail > 0 && need > avail) t.style.fontSize = Math.floor(parseFloat(getComputedStyle(t).fontSize) * avail / need * 0.96) + 'px';
    };
    fit();
    if (document.fonts?.ready) document.fonts.ready.then(() => { t.style.fontSize = ''; fit(); });
  }
  function showCard(l) {
    if (l.day) {
      S.day = l.day;
      if (/^(第[一二三四五六七八九十]+章|终章)/.test(String(l.day))) S.chapter = l.day;
    }
    updateHUD();
    autoSave(Math.max(0, S.i - 1));
    $('#dialogue').classList.add('hidden'); stopSkip(); sfx('page');
    const c = $('#card');
    if (cardTl) { cardTl.kill(); cardTl = null; }
    c.innerHTML = `<div class="card-bg-star"></div>
      <div class="scroll-banner">
        <div class="scroll-inner">
          ${l.day ? `<div class="card-d">${fill(l.day)}</div>` : ''}
          <div class="card-t">${cardTitleHTML(fill(l.card))}</div>
          <div class="card-s">${fill(l.sub || '')}</div>
        </div>
        <img class="scroll-seal" src="assets/ui/parts/seal.png" alt="">
      </div>`;
    c.classList.remove('hidden'); waitingChoice = true;
    fitCardTitle(c);
    const useGsap = window.gsap && !reduced();
    c.dataset.anim = useGsap ? 'gsap' : 'css';
    if (useGsap) {
      gsap.killTweensOf(c);
      gsap.set(c, { opacity: 1 });
      const banner = c.querySelector('.scroll-banner');
      // 优先让主标题（第六日等）最先显影，副标题与日期紧随，总时长 <= 0.45s，避免半透明发虚或漏显
      const cols = [c.querySelector('.card-t'), c.querySelector('.card-s'), c.querySelector('.card-d')].filter(Boolean);
      cardTl = gsap.timeline();
      cardTl.fromTo(banner, { clipPath: 'inset(0 0 100% 0)', y: -12 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.42, ease: 'power3.out' });
      if (cols.length) cardTl.fromTo(cols, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.07, ease: 'power2.out' }, 0.08);
    }
    let bindTimer = null, closed = false;
    const go = e => {
      e.stopPropagation();
      if (closed) return;
      closed = true;
      c.removeEventListener('click', go);
      if (cardTl) { cardTl.kill(); cardTl = null; }
      const finish = () => { c.classList.add('hidden'); c.innerHTML = ''; c.style.opacity = ''; waitingChoice = false; step(); };
      if (useGsap) gsap.to(c, { opacity: 0, duration: 0.2, ease: 'power2.out', onComplete: finish });
      else finish();
    };
    overlayCleanups.push(() => { closed = true; clearTimeout(bindTimer); c.removeEventListener('click', go); });
    bindTimer = setTimeout(() => { if (!closed) c.addEventListener('click', go); }, 300);
  }
  // 人物登场卡（{ intro: 'cuixuan' }）：独立海报整页，四角星转场进出，不干扰后方剧情立绘
  function showIntro(id) {
    S.introsShown = S.introsShown || {};
    if (settings.skipIntros || S.introsShown[id]) { step(); return; }
    const data = (typeof INTROS !== 'undefined' && INTROS[id]) || {};
    const ch = CHARACTERS[id] || {};
    if (!data.name && !ch.name) { step(); return; }
    S.introsShown[id] = true;
    $('#dialogue').classList.add('hidden'); stopSkip(); sfx('menu');
    waitingChoice = true;
    const name = data.name || ch.name || id;
    const en = data.en || ch.en || '';
    const title = data.title || ch.title || '';
    const lines = Array.isArray(data.lines) ? data.lines : (ch.bio ? [ch.bio] : []);
    const quote = data.quote || '';
    const verse = data.verse || ch.verse || '';
    const spriteFile = ch.sprites?.default || '';
    const bgFile = S.bg || 'corridor_rain.jpg';
    const el = $('#intro-card');
    const useGsap = window.gsap && !reduced();

    const mount = () => {
      el.className = '';
      el.innerHTML = `
        <div class="scr-bg profile-band" style="background-image:url(assets/bg/${bgFile})"></div>
        <svg class="intro-bg-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"></svg>
        ${spriteFile ? `<img class="intro-portrait" src="assets/chars/${spriteFile}" alt="${name}">` : ''}
        <div class="intro-block"></div>
        <div class="intro-en">${en}</div>
        <div class="intro-name">${name}</div>
        <div class="intro-left-stack">
          <div class="intro-meta">
            ${title ? `<div class="intro-title">${title}</div>` : ''}
            <div class="intro-lines">${lines.map(t => `<div class="intro-line">${t}</div>`).join('')}</div>
            <img class="intro-seal" src="assets/ui/parts/seal.png" alt="">
          </div>
          ${quote ? `<div class="intro-quote">${quote}</div>` : ''}
        </div>
        ${verse ? `<div class="intro-verse">${verse}</div>` : ''}`;
      const svg = el.querySelector('.intro-bg-svg');
      Decor.star(svg, 1290, 440, 390);
      Decor.orbit(svg, 1140, 500, 680, 290, -14, 'orbit wine-line', 2);
      Decor.orbit(svg, 980, 540, 540, 230, 14, 'orbit', 1);
      Decor.hexBand(svg, 940, 68, 288);
      el.classList.remove('hidden');
      el.dataset.anim = useGsap ? 'gsap' : 'css';
      if (useGsap) {
        gsap.killTweensOf(el);
        gsap.set(el, { opacity: 1 });
        const tl = gsap.timeline();
        const por = el.querySelector('.intro-portrait');
        if (por) tl.fromTo(por, { x: 60, opacity: 0, scale: 1.03 }, { x: 0, opacity: 1, scale: 1, duration: 0.62, ease: 'power3.out' }, 0.04);
        tl.fromTo(el.querySelector('.intro-block'), { x: -200, opacity: 0 }, { x: 0, opacity: .94, duration: 0.46, ease: 'power3.out' }, 0.04)
          .fromTo(el.querySelector('.intro-en'), { x: -90, opacity: 0 }, { x: 0, opacity: 1, duration: 0.44, ease: 'power3.out' }, 0.08)
          .fromTo(el.querySelector('.intro-name'), { x: -130, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 0.12)
          .fromTo(el.querySelector('.intro-meta'), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.46, ease: 'power3.out' }, 0.2);
        const lineEls = el.querySelectorAll('.intro-title, .intro-line');
        if (lineEls.length) tl.fromTo(lineEls, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.42, stagger: 0.16, ease: 'power2.out' }, 0.32);
        const qEl = el.querySelector('.intro-quote');
        if (qEl) tl.fromTo(qEl, { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.48);
        const vEl = el.querySelector('.intro-verse');
        if (vEl) tl.fromTo(vEl, { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.54);
      }
    };

    let closed = false, autoTimerIntro = null, bindTimerIntro = null;
    const dismiss = e => {
      if (e) e.stopPropagation();
      if (closed) return;
      closed = true;
      clearTimeout(autoTimerIntro); clearTimeout(bindTimerIntro);
      el.removeEventListener('click', dismiss);
      const cleanup = () => { el.classList.add('hidden'); el.innerHTML = ''; el.style.opacity = ''; waitingChoice = false; step(); };
      if (typeof Screens !== 'undefined' && Screens.wipe) Screens.wipe(cleanup);
      else cleanup();
    };
    const startHold = () => {
      if (closed) return;
      autoTimerIntro = setTimeout(() => dismiss(), 5000);
      bindTimerIntro = setTimeout(() => { if (!closed) el.addEventListener('click', dismiss); }, 250);
    };
    overlayCleanups.push(() => { closed = true; clearTimeout(autoTimerIntro); clearTimeout(bindTimerIntro); el.removeEventListener('click', dismiss); });
    if (typeof Screens !== 'undefined' && Screens.wipe) {
      Screens.wipe(() => { if (!closed) { mount(); startHold(); } });
    } else {
      mount(); startHold();
    }
  }
  // 京城地图·封面海报无框圆窗选户（{ map: ['lufu','shangfu','sitiantai'] } 或含 goto 的对象数组）
  function showMapSelect(items, opt = {}) {
    $('#dialogue').classList.add('hidden'); stopSkip(); sfx('page');
    waitingChoice = true;
    const places = (typeof MAP_PLACES !== 'undefined' && MAP_PLACES) || {};
    const list = (items || []).map(it => {
      const id = typeof it === 'string' ? it : it.id;
      const base = places[id] || { id, name: id, en: '', bg: 'shop_day.jpg', guaHint: '' };
      return Object.assign({}, base, typeof it === 'object' ? it : {});
    });
    const el = $('#map-select');
    const scrollMode = list.length > 4;
    el.classList.toggle('scroll-mode', scrollMode);
    el.innerHTML = `
      <div class="scr-bg profile-band" style="background-image:url(assets/bg/${S.bg || 'lantern_street.jpg'})"></div>
      <svg class="map-bg-svg full" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"></svg>
      <div class="map-top">
        <div class="map-h">${opt.mapTitle || '京城行路'}</div>
        <div class="map-sub">${opt.mapSub || 'Capital Visits · 择今日所往'}</div>
      </div>
      <div class="map-vstat map-vstat-l"><span>声名</span><b>${S.vars.shengming}</b></div>
      <div class="map-vstat map-vstat-r"><span>风声</span><b>${S.vars.fengsheng}</b></div>
      <button type="button" class="map-arrow map-prev" aria-label="向左">‹</button>
      <div class="map-viewport"><div class="map-track" style="gap:${list.length >= 4 ? 54 : 92}px">${list.map((p, k) => {
        const stepTop = scrollMode ? 0 : Math.round((list.length - 1 - k) * 48);
        return `<button type="button" class="map-card${k === 0 ? ' focus' : ''}" data-idx="${k}" data-id="${p.id}" style="--step-top:${stepTop}px">
          <div class="map-win-frame">
            <div class="map-win" style="background-image:url(assets/bg/${p.bg})"></div>
            <img class="map-win-frame-img" src="assets/ui/parts/round_window.png" alt="">
          </div>
          <div class="map-card-meta">
            <div class="map-card-name">${p.name}</div>
            ${p.desc ? `<div class="map-card-desc">${p.desc}</div>` : ''}
            ${p.guaHint ? `<div class="map-card-gua"><img class="map-gua-star" src="assets/ui/parts/star_red.png" alt=""><span>${p.guaHint}</span></div>` : ''}
          </div>
        </button>`;
      }).join('')}
      </div></div>
      <button type="button" class="map-arrow map-next" aria-label="向右">›</button>`;
    const svg = el.querySelector('.map-bg-svg');
    Decor.star(svg, 1520, 200, 56);
    Decor.star(svg, 390, 260, 18, 'star4', 'var(--ink)');
    Decor.star(svg, 1660, 760, 14);
    Decor.orbit(svg, 960, 445, 890, 210, -8, 'orbit wine-line', 2);
    Decor.orbit(svg, 960, 520, 740, 340, 13, 'orbit dashed', 2);
    Decor.orbit(svg, 1140, 480, 520, 190, -16, 'orbit light', 1);
    el.classList.remove('hidden');
    const vp = el.querySelector('.map-viewport');
    const cards = [...el.querySelectorAll('.map-card')];
    let cur = 0;
    const focusAt = idx => {
      cur = Math.max(0, Math.min(cards.length - 1, idx));
      cards.forEach((c, i) => c.classList.toggle('focus', i === cur));
      cards[cur].scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    };
    el.querySelector('.map-prev').onclick = e => { e.stopPropagation(); sfx('hover'); focusAt(cur - 1); };
    el.querySelector('.map-next').onclick = e => { e.stopPropagation(); sfx('hover'); focusAt(cur + 1); };
    vp.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { vp.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    const pickPlace = idx => {
      const chosen = list[idx];
      sfx('click');
      S.lastMap = chosen.id;
      S.log.push({ name: '行路', text: `赴${chosen.name}` });
      const donePick = () => {
        el.classList.add('hidden'); el.innerHTML = ''; el.style.opacity = '';
        waitingChoice = false;
        if (chosen.goto && labels[chosen.goto] !== undefined) S.i = labels[chosen.goto];
        step();
      };
      if (window.gsap && !reduced()) gsap.to(el, { opacity: 0, duration: 0.25, ease: 'power2.out', onComplete: donePick });
      else donePick();
    };
    cards.forEach((c, k) => {
      c.onmouseenter = () => { focusAt(k); };
      c.onclick = e => { e.stopPropagation(); pickPlace(k); };
    });
    if (window.gsap && !reduced()) {
      gsap.killTweensOf(el);
      gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' });
      gsap.fromTo(cards, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.48, stagger: 0.1, ease: 'power3.out' });
    }
  }
  // 玩法：起卦 / 梳头 / 结发
  async function runMini(l) {
    $('#dialogue').classList.add('hidden'); stopAuto(); waitingChoice = true;
    const r = l.mini === 'divine' ? await Mini.divine(l.opt || {})
      : l.mini === 'knot' ? await Mini.knot(l.opt || {})
      : await Mini.comb(l.opt || {});
    waitingChoice = false;
    if (l.mini === 'divine') { S.vars.gua_count = (S.vars.gua_count || 0) + 1; S.lastGua = r.gua; S.gua = r; (S.guas || (S.guas = [])).push({ gua: r.gua, upper: r.upper, lower: r.lower, bian: r.bian }); S.log.push({ name: '卦', text: `本卦 ${r.gua}（${r.upper}上${r.lower}下）` }); }
    if (l.mini === 'comb') {
      const set = { shengming: (r.styleOk ? 6 : r.style ? -3 : 0) - r.broken * 2 };
      if (r.collect === 'burn') { set.fengsheng = -2; set.shengming += 2; }
      if (r.collect === 'hide') { set.fengsheng = 8; set.luofa = 1; S.vars.hid = (S.vars.hid || 0) + 1; }
      if (r.collect === 'return') { set[l.opt.bond || 'yuan_lu'] = 8; }
      if (r.star) { set.xingpan = 1; S.vars['star_' + r.star] = 1; if (!(S.stars || (S.stars = [])).includes(r.star)) S.stars.push(r.star); }
      if (r.secondStar) { S.vars['star_' + r.secondStar] = 1; }
      if (r.qingsi) set.qingsi = r.qingsi;                                  // 读星耗青丝（负数）
      if (r.fengsheng) set.fengsheng = (set.fengsheng || 0) + r.fengsheng;  // 逆梳扯疼了人，风声涨
      set.yinqian = l.opt.pay || 0;
      S.vars.broken_last = r.broken; S.vars.styleok_last = r.styleOk ? 1 : 0; S.vars.hid_last = r.collect === 'hide' ? 1 : 0;
      applySet(set);
      S.log.push({ name: '梳头', text: `断发 ${r.broken}，${r.style ? '盘了' + r.style : ''}${r.star ? `，读出${r.star}${r.secondStar ? `与${r.secondStar}` : ''}` : ''}${r.qingsi ? `，青丝 ${r.qingsi}` : ''}${r.collect === 'hide' ? '，私藏了落发' : ''}` });
    }
    if (l.mini === 'knot') {
      const modeCode = r.mode === 'dead' ? 2 : r.mode === 'live' ? 1 : 0;
      const kNames = { tongxin: '同心结', tishen: '替身结', changsheng: '长生结', jie: '解结' };
      const modeNames = l.opt?.kind === 'jie' ? { dead: '旧结已散', fail: '失败' } : { dead: '死结', live: '活扣', fail: '失败' };
      const cost = Math.max(0, r.qingsiCost || 0);
      S.vars.knot_last_mode = modeCode;
      S.vars.knot_last_cost = cost;
      if (cost) applySet({ qingsi: -cost });
      S.log.push({ name: '结发', text: `${kNames[l.opt?.kind] || '结发'} · ${modeNames[r.mode] || r.mode}（${r.loops || 0}圈，青丝 -${cost}）` });
    }
    if (l.then) l.then(r, S.vars);
    updateHUD(); step();
  }

  // 选项：采用切片宣纸结扣图条，加 40% 黑幕遮罩 + 立绘压暗 + 画面中部居中排布（CG 场景下移避开脸部）
  function showChoices(all) {
    const list = all.filter(c => !c.if || cond(c.if));
    waitingChoice = true; stopSkip();
    const box = $('#choices'); box.innerHTML = '';
    box.classList.add('open');
    box.classList.toggle('over-cg', !!S.cg);
    $('#char-layer')?.classList.add('choices-open');
    document.body.classList.add('choosing');
    const lastLine = S.log[S.log.length - 1];
    if (lastLine && lastLine.text) {
      const q = document.createElement('div'); q.className = 'choice-q';
      q.innerHTML = (lastLine.name && lastLine.name !== '◆' ? `<b>${lastLine.name}</b>` : '') + lastLine.text;
      box.appendChild(q);
    }
    list.forEach(c => {
      const txt = fill(c.text);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice choice-hit';
      b.innerHTML = `<span class="choice-text${txt.length > 14 ? ' compact' : ''}">${txt}</span>`;
      b.addEventListener('mouseenter', () => sfx('hover'));
      b.addEventListener('click', e => { e.stopPropagation(); pick(c); });
      box.appendChild(b);
    });
    if (window.gsap && !reduced()) {
      gsap.fromTo(box.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, stagger: 0.07, ease: 'power3.out' });
    }
  }
  function pick(c) {
    sfx('click');
    const pWho = S?.player?.name || '你';
    S.log.push({ name: `◆ ${pWho}`, text: fill(c.text) });
    const box = $('#choices');
    box.innerHTML = ''; box.classList.remove('open', 'over-cg');
    $('#char-layer')?.classList.remove('choices-open');
    document.body.classList.remove('choosing');
    waitingChoice = false;
    if (c.set) applySet(c.set);
    if (c.goto) S.i = labels[c.goto];
    autoSave(S.i);
    step();
  }

  function toggleAuto() { auto = !auto; if (auto) { skip = false; if (!typing && !waitingChoice) step(); } syncButtons(); }
  function toggleSkip() { skip = !skip; if (skip) { auto = false; advance(); } syncButtons(); }
  function stopAuto() { auto = false; skip = false; clearTimeout(autoTimer); syncButtons(); }
  function stopSkip() { skip = false; clearTimeout(autoTimer); syncButtons(); }
  function syncButtons() { document.querySelector('[data-act=auto]').classList.toggle('on', auto); document.querySelector('[data-act=skip]').classList.toggle('on', skip); }

  // 存读档：保存当前行之前的位置，读档后重放到台词（自动档存为 saves.auto，在每张日卡与每次选项后刷新）
  function snapshot(idxOverride = null) {
    const idx = idxOverride == null ? Math.max(0, S.i - 1) : Math.max(0, idxOverride);
    return JSON.parse(JSON.stringify({ ...S, i: idx, time: Date.now(), line: idxOverride == null ? fullText : '' }));
  }
  function autoSave(idxOverride = null) {
    if (!S) return;
    const all = load('saves') || {};
    all.auto = snapshot(idxOverride);
    store('saves', all);
  }
  function saveSlot(n, idxOverride = null) { const all = load('saves') || {}; all[n] = snapshot(idxOverride); store('saves', all); }
  function loadSlot(n) {
    const all = load('saves') || {}; if (!all[n]) return false;
    clearOverlays();
    if (typeof Screens !== 'undefined') Screens.hideAll();
    $('#hud')?.classList.remove('hidden');
    $('#dialogue')?.classList.add('hidden');
    stopAuto(); waitingChoice = false; document.body.classList.remove('choosing');
    $('#choices').innerHTML = ''; $('#choices').classList.remove('open', 'over-cg');
    $('#char-layer')?.classList.remove('choices-open');
    S = JSON.parse(JSON.stringify(all[n]));
    S.introsShown = S.introsShown || {}; S.tipsShown = S.tipsShown || {}; S.rumors = S.rumors || {};
    if (!S.player || !S.player.name) S.player = { name: '无名', nick: '', shichen: '不记得' };
    restoreVisuals(); step(); return true;
  }
  const lastSlot = () => { const a = load('saves') || {}; let best = null; for (const k in a) if (!best || a[k].time > a[best].time) best = k; return best; };
  const continueSlot = () => { const a = load('saves') || {}; return a.auto ? 'auto' : lastSlot(); };
  return {
    newGame, clearOverlays, advance, toggleAuto, toggleSkip, stopAuto, saveSlot, autoSave, loadSlot, settings, applyStageMode, showTip,
    saves: () => load('saves') || {}, endings: () => load('endings') || [], cgs: () => load('cgs') || [],
    state: () => S, store, load, hasSave: () => Object.keys(load('saves') || {}).length > 0,
    lastSlot, continueSlot,
  };
})();
