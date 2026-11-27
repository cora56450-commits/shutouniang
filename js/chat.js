// 玩家自带 API 的自由对话（默认 DeepSeek，兼容所有支持 CORS 的 OpenAI 格式接口）
// API 配置仅保存在浏览器的 localStorage（stn_api），未填写 Key 时走本地占位回应
const Chat = (() => {
  const E = Decor.el;
  const DEFAULT_CFG = { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat', apiKey: '' };
  const histories = {};

  function getConfig() {
    const saved = Engine.load('api');
    if (!saved) return Object.assign({}, DEFAULT_CFG);
    const merged = Object.assign({}, DEFAULT_CFG, saved);
    // 旧版未填 Key 的默认 OpenAI 配置自动升级为 DeepSeek 默认值
    if (!merged.apiKey && merged.baseUrl === 'https://api.openai.com/v1' && merged.model === 'gpt-4o-mini') {
      return Object.assign({}, DEFAULT_CFG);
    }
    return merged;
  }
  function saveConfig(patch) {
    const next = Object.assign(getConfig(), patch);
    Engine.store('api', next);
    return next;
  }
  function endpointOf(baseUrl) {
    return (baseUrl || DEFAULT_CFG.baseUrl).replace(/\/+$/, '') + '/chat/completions';
  }
  function friendlyError(status, err) {
    if (status === 401 || status === 403) return 'Key 不对或没权限';
    if (status === 404) return '接口地址或模型名不对';
    if (status === 429) return '额度用完或请求太快';
    if (status) return `请求出错（HTTP ${status}），请检查接口地址与模型名称`;
    if (err && /abort/i.test(err.name || '')) return '请求超时，请稍后再试';
    return '这个服务商不允许网页直接调用，换一个兼容 OpenAI 格式、允许浏览器调用的服务商';
  }
  // 没起名的旧存档：name 为「无名」、nick 可能是旧默认值「阿姐」，都当作没有
  function playerIdentity() {
    const pl = Engine.state()?.player;
    const name = pl?.name && pl.name !== '无名' ? pl.name : '';
    const nick = name && pl?.nick && pl.nick !== '阿姐' ? pl.nick : '';
    return { name, nick };
  }
  // 角色的「迷雾」提示：从当前行 st.i 往回找最近一个带「第X章 / 终章」前缀的 card 行，序章回退「第一章」
  function chapterKeyOf(st) {
    const lines = (typeof SCRIPT !== 'undefined' && Array.isArray(SCRIPT.lines)) ? SCRIPT.lines : [];
    const idx = Math.min(lines.length, Math.max(0, st?.i ?? 0));
    for (let k = idx - 1; k >= 0; k--) {
      const d = lines[k]?.day;
      if (!d) continue;
      const m = String(d).match(/^(第[一二三四五六七八九十]+章|终章)/);
      if (m) return m[1];
    }
    return '第一章';
  }
  function chatPromptOf(c, st) {
    const cp = c.chatPrompt;
    if (!cp) return '';
    if (typeof cp === 'string') return cp;
    return cp[chapterKeyOf(st)] || cp.default || '';
  }
  function buildSystemPrompt(id) {
    const c = CHARACTERS[id];
    const st = Engine.state();
    const yuan = st?.vars?.[c.bond] ?? 0;
    const f = st?.vars?.fengsheng ?? 0;
    const pl = playerIdentity();
    return [
      `你是半架空唐风宫廷玄幻解谜游戏中的角色「${c.name}」（${c.title}）。`,
      `人物简介：${c.info}`,
      `判词基调：${c.verse}`,
      pl.name
        ? `玩家（梳头娘子）名叫 ${pl.name}${pl.nick ? `，熟人叫她 ${pl.nick}` : ''}。`
        : '玩家（梳头娘子）没有留下名字。称呼她「掌饰」或「你」，不要叫她「阿姐」，也不要替她起名字。',
      `当前状态参考：与梳头娘子的缘值为 ${yuan}，当前宫中风声为 ${f}。`,
      chatPromptOf(c, st),
      '你只知道到目前为止已经发生过的事：不预言、不暗示将来的走向与结局，被问到未来或换命之类的事时，按你此刻的处境含糊带过或回避。',
      `请始终以第一人称、贴合唐风古意又克制自然的口吻与玩家对话，每次回复 1～3 句即可，不要跳出设定。`,
    ].filter(Boolean).join('\n');
  }

  async function callChatAPI(cfg, messages, extra = {}) {
    const key = (cfg.apiKey || '').trim();
    if (!key) throw new Error('请先填写 API Key');
    let res;
    try {
      res = await fetch(endpointOf(cfg.baseUrl), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + key,
        },
        body: JSON.stringify({
          model: (cfg.model || '').trim() || DEFAULT_CFG.model,
          messages,
          temperature: extra.temperature ?? 0.8,
          ...(extra.max_tokens ? { max_tokens: extra.max_tokens } : {}),
        }),
      });
    } catch (err) {
      throw new Error(friendlyError(0, err));
    }
    if (!res.ok) throw new Error(friendlyError(res.status));
    return res.json();
  }

  async function testConnection(patch = null) {
    const cfg = patch ? Object.assign(getConfig(), patch) : getConfig();
    const data = await callChatAPI(cfg, [{ role: 'user', content: '你好' }], { temperature: 0.2, max_tokens: 16 });
    return { ok: true, model: data?.model || cfg.model || DEFAULT_CFG.model };
  }

  // 接口占位：有 API Key 时按 OpenAI 兼容格式发起请求；未填 Key 时返回本地占位台词
  async function requestReply(id, userText) {
    const cfg = getConfig();
    const c = CHARACTERS[id];
    const hist = histories[id] || (histories[id] = []);
    hist.push({ role: 'user', content: userText });

    if (!cfg.apiKey || !cfg.apiKey.trim()) {
      await new Promise(r => setTimeout(r, 260));
      const pool = c.chatSamples || ['……'];
      const reply = pool[(hist.length - 1) % pool.length];
      hist.push({ role: 'assistant', content: reply });
      return { text: reply, placeholder: true };
    }

    try {
      const data = await callChatAPI(cfg, [{ role: 'system', content: buildSystemPrompt(id) }, ...hist.slice(-12)], { max_tokens: 300 });
      const reply = data?.choices?.[0]?.message?.content?.trim() || '（对方沉默未语。）';
      hist.push({ role: 'assistant', content: reply });
      return { text: reply, placeholder: false };
    } catch (err) {
      hist.pop();
      throw err;
    }
  }

  function open(id, backFn) {
    const c = CHARACTERS[id];
    if (!c) return;
    Screens.hideAll();
    const el = document.getElementById('screen-chat');
    el.innerHTML = '';
    el.classList.remove('hidden');

    const bg = document.createElement('div');
    bg.className = 'scr-bg profile-band divine-band';
    bg.style.backgroundImage = 'url(assets/bg/corridor_rain.jpg)';
    el.appendChild(bg);
    const veil = document.createElement('div');
    veil.className = 'divine-veil chat-veil';
    el.appendChild(veil);

    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 1920 1080');
    s.setAttribute('class', 'full');
    Decor.star(s, 450, 500, 390, 'star4', 'rgba(155,27,48,.16)');
    E('ellipse', { cx: 520, cy: 520, rx: 520, ry: 280, transform: 'rotate(-10 520 520)', class: 'orbit wine-line' }, s);
    E('ellipse', { cx: 920, cy: 540, rx: 740, ry: 340, transform: 'rotate(8 920 540)', class: 'orbit dashed' }, s);
    Decor.hexBand(s, 965, 62, 288);
    el.appendChild(s);

    const cfg = getConfig();
    const hasKey = !!(cfg.apiKey && cfg.apiKey.trim());
    const yuan = Engine.state()?.vars?.[c.bond] ?? 0;
    const pl = Engine.state()?.player;
    const userSpeaker = pl?.name || '你';

    const spriteFile = (id === 'lujiuniang' && (Engine.state()?.vars?.lu_married >= 1) && c.sprites.donggong) ? c.sprites.donggong : c.sprites.default;
    el.insertAdjacentHTML('beforeend', `
      <h2 class="split-h2">${c.name}</h2>
      <div class="script-title vert">Free Talk</div>
      <img class="chat-portrait" src="assets/chars/${spriteFile}" onerror="this.style.opacity=0">
      <div class="chat-panel">
        <div class="chat-head">
          <div class="chat-title-row">
            <span class="chat-name">${c.name}</span>
            <span class="chat-meta">${c.title}　·　缘 <b>${yuan}</b></span>
          </div>
          <div class="chat-api-status ${hasKey ? 'ready' : ''}">
            <img class="chat-star" src="assets/ui/parts/star_red.png" alt="">
            <span>${hasKey ? `已接入 · ${cfg.model}` : '占位预览 · 未填 Key'}</span>
            <button type="button" class="chat-set-btn">去设置</button>
          </div>
        </div>
        <div class="chat-messages"></div>
        <form class="chat-form">
          <input class="chat-input" type="text" placeholder="向${c.name}说些什么……（回车发送）" autocomplete="off">
          <button class="chat-send paper-tag-h" type="submit">
            <span class="paper-tag-h-bg" aria-hidden="true"></span>
            <span class="paper-tag-h-txt">递话</span>
          </button>
        </form>
      </div>
    `);

    if (typeof Screens !== 'undefined' && Screens.setBack) Screens.setBack(backFn);
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'back';
    back.innerHTML = `<img class="back-star" src="assets/ui/parts/star_red.png" alt="">返回`;
    back.onclick = e => { e.stopPropagation(); if (typeof Sfx !== 'undefined') Sfx.play('click'); backFn(); };
    el.appendChild(back);

    const setBtn = el.querySelector('.chat-set-btn');
    if (setBtn) {
      setBtn.onclick = e => {
        e.stopPropagation();
        if (typeof Sfx !== 'undefined') Sfx.play('click');
        Screens.settings(() => open(id, backFn));
      };
    }

    const msgBox = el.querySelector('.chat-messages');
    const hist = histories[id] || [];
    function appendMsg(role, text, note) {
      const div = document.createElement('div');
      div.className = 'chat-msg ' + role;
      const who = role === 'user' ? userSpeaker : c.name;
      div.innerHTML = role === 'sys'
        ? `<div class="msg-body"></div>`
        : `<div class="msg-who">${who}${note ? `<span>${note}</span>` : ''}</div><div class="msg-body"></div>`;
      div.querySelector('.msg-body').textContent = text;
      msgBox.appendChild(div);
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    if (hist.length === 0) {
      appendMsg('npc', c.verse ? `「${c.verse}」` : '……', hasKey ? '开场' : '占位预览');
    } else {
      hist.forEach(m => appendMsg(m.role === 'user' ? 'user' : 'npc', m.content));
    }

    const form = el.querySelector('.chat-form');
    const input = el.querySelector('.chat-input');
    const sendBtn = el.querySelector('.chat-send');
    const sendTxt = el.querySelector('.paper-tag-h-txt');
    el.onclick = e => e.stopPropagation();

    form.onsubmit = async e => {
      e.preventDefault();
      e.stopPropagation();
      const text = input.value.trim();
      if (!text || sendBtn.disabled) return;
      if (typeof Sfx !== 'undefined') Sfx.play('click');
      input.value = '';
      appendMsg('user', text);
      sendBtn.disabled = true;
      sendTxt.textContent = '候语…';
      try {
        const res = await requestReply(id, text);
        if (typeof Sfx !== 'undefined') Sfx.play('page');
        appendMsg('npc', res.text, res.placeholder ? '占位回应' : '');
      } catch (err) {
        appendMsg('sys', '请求失败：' + (err.message || '请检查设置里的接口地址与 API Key'));
      } finally {
        sendBtn.disabled = false;
        sendTxt.textContent = '递话';
        input.focus();
      }
    };
  }

  return { DEFAULT_CFG, getConfig, saveConfig, buildSystemPrompt, testConnection, requestReply, open };
})();
