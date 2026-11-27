#!/usr/bin/env node
// 梳头娘 · 剧本静态检查 + 导出全文
// 用法：node story_lint.js <03_游戏 目录> [导出全文.md]
// 只读剧本，不改任何文件。
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || '.');
const OUT = process.argv[3];

// 1. 按 index.html 的顺序加载 data/*.js
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(data\/[^"]+)"/g)].map(m => m[1]);
const stub = () => new Proxy(function () {}, { get: () => stub(), apply: () => stub() });
const ctx = { console, window: {}, document: stub(), localStorage: stub(), navigator: {} };
ctx.window = ctx; vm.createContext(ctx);
let src = '';
for (const f of files) src += fs.readFileSync(path.join(ROOT, f), 'utf8') + '\n;\n';
src += '\n;this.__S = SCRIPT; this.__C = (typeof CHARACTERS!=="undefined")?CHARACTERS:{};';
vm.runInContext(src, ctx, { filename: 'data-bundle.js' });
const L = ctx.__S.lines, C = ctx.__C;
const engine = fs.existsSync(path.join(ROOT, 'js/engine.js')) ? fs.readFileSync(path.join(ROOT, 'js/engine.js'), 'utf8') : '';

const issues = [];
const add = (lvl, i, msg) => issues.push({ lvl, i, msg });
const desc = l => JSON.stringify(l).slice(0, 90);

// 2. label / goto
const labels = {};
L.forEach((l, i) => { if (l.label) { if (labels[l.label] !== undefined) add('错误', i, `label 重名：${l.label}（第一次在 ${labels[l.label]}）`); else labels[l.label] = i; } });
const targets = [];
L.forEach((l, i) => {
  if (l.goto) targets.push([i, l.goto]);
  (l.choice || []).forEach(o => o.goto && targets.push([i, o.goto]));
  (l.map || []).forEach(o => o && o.goto && targets.push([i, o.goto]));
});
targets.forEach(([i, t]) => { if (labels[t] === undefined) add('错误', i, `goto 找不到 label：${t}`); });
const used = new Set(targets.map(t => t[1]));
Object.keys(labels).forEach(k => { if (!used.has(k)) add('提示', labels[k], `label 没有任何 goto 指向（顺序走下来也能到就没事）：${k}`); });

// 3. 变量：读了但从没设过
const setVars = new Set(), readVars = {};
const scanSet = s => s && Object.keys(s).forEach(k => setVars.add(k));
const scanIf = (c, i) => c && String(c).split(/&&|\|\|/).forEach(p => { const m = p.trim().match(/^([a-zA-Z_]\w*)/); if (m) (readVars[m[1]] = readVars[m[1]] || []).push(i); });
L.forEach((l, i) => { scanSet(l.set); scanIf(l.if, i); (l.choice || []).forEach(o => { scanSet(o.set); scanIf(o.if, i); }); });
Object.entries(readVars).forEach(([v, is]) => {
  if (!setVars.has(v) && !new RegExp('\\b' + v + '\\b').test(engine)) add('警告', is[0], `变量 ${v} 被判断了 ${is.length} 次，但剧本里从没 set 过，引擎里也没初始化`);
});
// 设了从不读
setVars.forEach(v => { if (!readVars[v] && !new RegExp('\\b' + v + '\\b').test(engine)) add('提示', -1, `变量 ${v} 设过但从没被判断过（可能是伏笔没回收）`); });

// 4. 人物与素材
const chk = (id, i, what) => { if (id && !C[id]) add('警告', i, `${what} 用了 characters.js 里没有的角色：${id}`); };
L.forEach((l, i) => { chk(l.say, i, 'say'); chk(l.show, i, 'show'); });
const exists = (dir, f) => fs.existsSync(path.join(ROOT, 'assets', dir, f));
L.forEach((l, i) => {
  if (l.bg && !exists('bg', l.bg)) add('错误', i, `背景文件不存在：${l.bg}`);
  if (l.cg && !exists('cg', l.cg)) add('错误', i, `CG 文件不存在：${l.cg}`);
});

// 5. 可达性：从第 0 行走所有分支
const reach = new Array(L.length).fill(false), stack = [0];
const stop = l => l.end; // ending 只点亮星盘，之后继续往下走（卦辞等）
while (stack.length) {
  const i = stack.pop(); if (i < 0 || i >= L.length || reach[i]) continue;
  reach[i] = true; const l = L[i];
  if (stop(l)) continue;
  if (l.map) { l.map.forEach(o => o && o.goto && labels[o.goto] !== undefined && stack.push(labels[o.goto])); continue; }
  if (l.choice) { l.choice.forEach(o => o.goto && labels[o.goto] !== undefined ? stack.push(labels[o.goto]) : stack.push(i + 1)); continue; }
  if (l.goto && labels[l.goto] !== undefined) { stack.push(labels[l.goto]); if (l.if) stack.push(i + 1); continue; }
  stack.push(i + 1);
}
let run = null;
L.forEach((l, i) => {
  if (!reach[i]) { if (run === null) run = i; }
  if ((reach[i] || i === L.length - 1) && run !== null) { const e = reach[i] ? i - 1 : i; add('警告', run, `第 ${run}–${e} 行走不到（死代码）：${desc(L[run])}`); run = null; }
});
const endings = L.map((l, i) => [l, i]).filter(([l]) => l.ending);
endings.forEach(([l, i]) => { if (!reach[i]) add('错误', i, `结局「${l.ending}」走不到`); });

// 6. 残留文字
L.forEach((l, i) => { const t = (l.text || '') + (l.sub || ''); if (/待续|TODO|试玩版|占位|XXX|未完/.test(t)) add('警告', i, `残留占位文字：${t.slice(0, 40)}`); });

// 7. 人物首次开口是否早于登场卡
const intro = {}, firstSay = {};
L.forEach((l, i) => { if (l.intro && intro[l.intro] === undefined) intro[l.intro] = i; if (l.say && firstSay[l.say] === undefined) firstSay[l.say] = i; });
Object.entries(intro).forEach(([id, i]) => { if (firstSay[id] !== undefined && firstSay[id] < i) add('提示', firstSay[id], `${id} 在登场卡（${i}）之前就开口了`); });

// 输出
const order = { '错误': 0, '警告': 1, '提示': 2 };
issues.sort((a, b) => order[a.lvl] - order[b.lvl] || a.i - b.i);
const cnt = k => issues.filter(x => x.lvl === k).length;
console.log(`剧本共 ${L.length} 行，label ${Object.keys(labels).length} 个，结局 ${endings.length} 处。错误 ${cnt('错误')} / 警告 ${cnt('警告')} / 提示 ${cnt('提示')}`);
issues.forEach(x => console.log(`[${x.lvl}] ${x.i >= 0 ? '#' + x.i : ''} ${x.msg}`));

// 导出全文（带行号、分支标记），给人读剧情衔接
if (OUT) {
  const name = id => (C[id] && C[id].name) || id;
  const out = ['# 梳头娘 · 剧本全文（自动导出，只读）', ''];
  L.forEach((l, i) => {
    const n = String(i).padStart(4, ' ');
    if (l.card) out.push('', `## ${l.card}${l.sub ? ' · ' + l.sub : ''}${l.day ? '（' + l.day + '）' : ''}`);
    else if (l.label) out.push(`\n${n} ▼ [${l.label}]`);
    else if (l.say) out.push(`${n} ${name(l.say)}：${l.text}`);
    else if (l.text) out.push(`${n} ${l.text}`);
    else if (l.choice) { out.push(`${n} ◆ 选项`); l.choice.forEach(o => out.push(`       - ${o.text}${o.if ? ' 〔需 ' + o.if + '〕' : ''}${o.set ? ' ' + JSON.stringify(o.set) : ''} → ${o.goto || '下一行'}`)); }
    else if (l.goto) out.push(`${n} ↪ ${l.if ? '若 ' + l.if + ' ' : ''}跳到 [${l.goto}]`);
    else if (l.set) out.push(`${n} · 设 ${JSON.stringify(l.set)}`);
    else if (l.ending) out.push(`${n} ■ 结局「${l.ending}」`);
    else if (l.end) out.push(`${n} ■ END`);
    else if (l.bg) out.push(`${n} 〔场景 ${l.bg}〕`);
    else if (l.cg) out.push(`${n} 〔CG ${l.cg}〕`);
    else if (l.mini) out.push(`${n} 〔小游戏 ${l.mini}〕`);
    else if (l.intro) out.push(`${n} 〔登场 ${name(l.intro)}〕`);
    else if (l.tip) out.push(`${n} 〔教学 ${l.tip.t}〕`);
  });
  fs.writeFileSync(OUT, out.join('\n'));
  console.log('全文已导出：' + OUT);
}
