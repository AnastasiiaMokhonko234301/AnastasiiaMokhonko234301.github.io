/* KRAFTON page: scattered reports fly together into one dashboard, character by character. Press again to scatter them. */
const box = document.querySelector('[data-gather-view]'), pre = box.querySelector('pre'), btn = document.querySelector('[data-gather]'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const card = (t, w = 15) => ['+' + '-'.repeat(w - 2) + '+', '| ' + t.padEnd(w - 4) + ' |', '| ' + '='.repeat(Math.max(3, t.length - 2)).padEnd(w - 4) + ' |', '| ' + '='.repeat(Math.max(4, t.length)).padEnd(w - 4) + ' |', '+' + '-'.repeat(w - 2) + '+'];
const NAMES = ['Export', 'Sheet', 'REST API', 'MCP server', 'Export', 'Sheet'];
let bits = [], cols = 72, rows = 24, k = 0, to = 0, raf = 0, last = 0;
function lay() {
  const small = innerWidth <= 700; cols = small ? 40 : 72; rows = small ? 30 : 22; bits = [];
  const from = small ? [[1, 0], [22, 3], [3, 8], [21, 12], [0, 17], [20, 22]] : [[2, 1], [28, 0], [54, 3], [8, 12], [33, 14], [56, 11]], bw = small ? 38 : 58, x0 = Math.floor((cols - bw) / 2), y0 = small ? 5 : 2, bh = small ? 20 : 18, end = [];
  const put = (x, y, c, hot) => c !== ' ' && end.push({ x, y, c, hot }), line = (x, y, t, h) => [...t].forEach((c, i) => put(x + i, y, c, h));
  line(x0, y0, '+' + '-'.repeat(bw - 2) + '+'); line(x0, y0 + 2, '+' + '-'.repeat(bw - 2) + '+'); line(x0, y0 + bh - 1, '+' + '-'.repeat(bw - 2) + '+'); for (let y = 1; y < bh - 1; y++) if (y !== 2) { put(x0, y0 + y, '|'); put(x0 + bw - 1, y0 + y, '|'); } line(x0 + 2, y0 + 1, 'One dashboard', 1);
  const names = ['Exports', 'Sheets', 'REST APIs', 'MCP servers']; names.forEach((n, i) => line(x0 + 3, y0 + 4 + i * 3, n)); [0, 1, 2, 3].forEach(i => line(x0 + 3, y0 + 5 + i * 3, '.'.repeat(small ? 12 : 16)));
  for (let i = 0; i < (small ? 5 : 8); i++) { const h = [4, 7, 5, 9, 8, 11, 10, 12][i], X = x0 + (small ? 18 : 24) + i * 4; for (let y = 0; y < h; y++) line(X, y0 + bh - 3 - y, '##', i % 3 === 1); }
  const start = []; from.forEach(([x, y], n) => card(NAMES[n]).forEach((l, j) => [...l].forEach((c, i) => c !== ' ' && start.push({ x: x + i, y: y + j, c }))));
  // every character of the dashboard comes out of a report
  end.sort((a, b) => a.x + a.y * .3 - b.x - b.y * .3); start.sort((a, b) => a.x + a.y * .3 - b.x - b.y * .3); const n = Math.max(start.length, end.length);
  for (let i = 0; i < n; i++) { const a = start[Math.floor(i * start.length / n)], b = end[Math.floor(i * end.length / n)]; bits.push({ a, b, d: (Math.sin(i * 91.7) * .5 + .5) * .45, r: Math.sin(i * 37.1) }); }
}
function draw() {
  const g = Array.from({ length: rows }, () => Array(cols).fill(' ')), hot = new Set();
  for (const { a, b, d, r } of bits) { let t = Math.max(0, Math.min(1, (k - d) / .55)); t = t * t * (3 - 2 * t); const arc = Math.sin(t * Math.PI), x = Math.round(a.x + (b.x - a.x) * t + arc * r * 5), y = Math.round(a.y + (b.y - a.y) * t - arc * (2 + r * 3)); if (x < 0 || y < 0 || x >= cols || y >= rows) continue; g[y][x] = t > .5 ? b.c : a.c; if (b.hot && t > .9) hot.add(y * cols + x); else hot.delete(y * cols + x); }
  pre.innerHTML = g.map((l, y) => l.map((c, x) => { const e = c === '<' ? '&lt;' : c === '&' ? '&amp;' : c; return hot.has(y * cols + x) ? `<b>${e}</b>` : e; }).join('')).join('\n');
}
const step = now => { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt / 1.7); draw(); if (k !== to) raf = requestAnimationFrame(step); else { raf = 0; last = 0; } };
const set = v => { to = v; btn.setAttribute('aria-pressed', !!v); btn.textContent = v ? 'Scatter them again' : 'Gather the reports'; if (still) { k = to; draw(); } else raf ||= requestAnimationFrame(step); };
btn.addEventListener('click', () => { set(to ? 0 : 1); if (to) dispatchEvent(new CustomEvent('creature', { detail: { act: 'Cheer', done: false } })); });
lay(); draw(); let w = innerWidth; addEventListener('resize', () => { if (w === innerWidth) return; w = innerWidth; lay(); draw(); });
