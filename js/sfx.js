// 音效占位管理器：点击、翻页、选项悬停、菜单展开
// 资源文件放在 assets/sfx/{click,page,hover,menu}.wav（当前为静音占位，直接替换同名文件即可生效）
const Sfx = (() => {
  const SLOTS = {
    click: 'assets/sfx/click.wav',
    page: 'assets/sfx/page.wav',
    hover: 'assets/sfx/hover.wav',
    menu: 'assets/sfx/menu.wav',
  };
  const pool = {};
  let lastHover = 0;

  function load(name) {
    if (!SLOTS[name]) return null;
    if (!pool[name]) {
      const a = new Audio(SLOTS[name]);
      a.preload = 'auto';
      pool[name] = a;
    }
    return pool[name];
  }

  function play(name) {
    if (name === 'hover') {
      const now = performance.now();
      if (now - lastHover < 80) return;
      lastHover = now;
    }
    const vol = Math.max(0, Math.min(1, (((typeof Engine !== 'undefined' ? Engine.settings?.sfxVolume : 70) ?? 70) / 100)));
    if (vol <= 0) return;
    const base = load(name);
    if (!base) return;
    try {
      const a = base.cloneNode();
      a.volume = vol;
      a.play().catch(() => {});
    } catch (e) {}
  }

  return { play, SLOTS };
})();
