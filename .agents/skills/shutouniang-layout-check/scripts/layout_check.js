// 梳头娘排版自检：在页面里执行，返回问题列表。用法：Playwright page.evaluate(文件内容) 或粘到控制台。
(() => {
  const issues = [];
  const visible = el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05 && r.width > 0 && r.height > 0;
  };
  const label = el => (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') || el.tagName.toLowerCase();
  // 找出直接含文字的元素
  const els = [...document.querySelectorAll('body *')].filter(el =>
    visible(el) && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  const boxes = [];
  for (const el of els) {
    const text = el.textContent.replace(/\s+/g, '');
    if (!text) continue;
    const vertical = getComputedStyle(el).writingMode.startsWith('vertical');
    // 逐字取位置，按行（竖排按列）分组
    const chars = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      for (let i = 0; i < node.textContent.length; i++) {
        if (/\s/.test(node.textContent[i])) continue;
        const rg = document.createRange(); rg.setStart(node, i); rg.setEnd(node, i + 1);
        const r = rg.getClientRects()[0]; if (r) chars.push({ c: node.textContent[i], r });
      }
    }
    if (!chars.length) continue;
    const key = r => Math.round(vertical ? r.left : r.top);
    const lines = [];
    for (const ch of chars) {
      const k = key(ch.r);
      let ln = lines.find(l => Math.abs(l.k - k) < (vertical ? ch.r.width : ch.r.height) * 0.5);
      if (!ln) lines.push(ln = { k, cs: [] });
      ln.cs.push(ch.c);
    }
    if (lines.length > 1) {
      const last = lines[lines.length - 1].cs;
      if (last.length === 1) issues.push({ type: 'orphan', el: label(el), text: text.slice(0, 30), last: last.join('') });
      if (text.length <= 8) issues.push({ type: 'wrap-short', el: label(el), text, lines: lines.length });
    }
    const r = el.getBoundingClientRect(), p = el.parentElement && el.parentElement.getBoundingClientRect();
    if (p && (r.left < p.left - 1 || r.right > p.right + 1 || r.top < p.top - 1 || r.bottom > p.bottom + 1)
        && getComputedStyle(el.parentElement).overflow === 'visible')
      issues.push({ type: 'overflow', el: label(el), text: text.slice(0, 20) });
    boxes.push({ el, r, text });
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (ix > 4 && iy > 4) issues.push({ type: 'overlap', a: label(a.el) + ' ' + a.text.slice(0, 10), b: label(b.el) + ' ' + b.text.slice(0, 10) });
  }
  return issues;
})();
