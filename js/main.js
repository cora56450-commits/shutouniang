// 入口：舞台缩放、点击推进、快捷键
if (window.gsap && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
  document.documentElement.classList.add('gsap');
}
function fit() {
  const w = document.documentElement.clientWidth || innerWidth;
  const h = document.documentElement.clientHeight || innerHeight;
  const s = Math.min(w / 1920, h / 1080);
  $('#stage').style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fit);
if (window.visualViewport) visualViewport.addEventListener('resize', fit);
fit();
$('#dialogue').addEventListener('click', () => Engine.advance());
$('#char-layer').parentElement.addEventListener('click', e => {
  if (e.target.closest('.screen,#controls,.choice,#dialogue')) return;
  if (!$('#dialogue').classList.contains('hidden') && Screens) Engine.advance();
});
document.querySelectorAll('#controls button').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation();
  if (typeof Sfx !== 'undefined') Sfx.play('click');
  const a = b.dataset.act;
  if (a === 'auto') Engine.toggleAuto();
  if (a === 'skip') Engine.toggleSkip();
  if (a === 'log') Screens.log(() => Screens.hideAll());
  if (a === 'menu') Screens.menu();
}));
addEventListener('keydown', e => {
  const anyScreen = [...document.querySelectorAll('.screen')].some(s => !s.classList.contains('hidden'));
  const onTitle = !document.getElementById('screen-title').classList.contains('hidden');
  if (e.key === 'Escape') {
    if (Screens.goBack()) return;
    if (!onTitle && !anyScreen && $('#minigame').classList.contains('hidden') && $('#card').classList.contains('hidden') && $('#intro-card').classList.contains('hidden') && $('#map-select').classList.contains('hidden') && $('#tip-card').classList.contains('hidden')) {
      Screens.menu();
    }
    return;
  }
  const miniOpen = !$('#minigame').classList.contains('hidden');
  if ((e.key === ' ' || e.key === 'Enter') && !anyScreen && !miniOpen) Engine.advance();
});
// 鼠标右键统一返回上一层（主界面对话期间则唤起菜单）
$('#stage').addEventListener('contextmenu', e => {
  if (e.target.closest('input, textarea')) return;
  e.preventDefault();
  if (Screens.goBack()) return;
  const anyScreen = [...document.querySelectorAll('.screen')].some(s => !s.classList.contains('hidden'));
  const onTitle = !document.getElementById('screen-title').classList.contains('hidden');
  if (!onTitle && !anyScreen && $('#minigame').classList.contains('hidden') && $('#card').classList.contains('hidden') && $('#intro-card').classList.contains('hidden') && $('#map-select').classList.contains('hidden') && $('#tip-card').classList.contains('hidden')) {
    Screens.menu();
  }
});
Screens.title();
