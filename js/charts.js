/* Charts drawn as plain SVG from the data in the page: the path (a timeline you can click),
   the results (bars that grow in) and the skills seed head (tools radiating from their area). */
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };
const data = id => { const s = document.getElementById(id); return s ? JSON.parse(s.textContent) : null; };

/* ---------------------------------------------------------------- the path */
document.querySelectorAll('[data-timeline]').forEach(box => {
  const rows = data(box.dataset.timeline); if (!rows) return;
  const detail = document.querySelector(box.dataset.detail);
  const t0 = new Date('2023-07-01'), t1 = new Date('2027-12-31'), now = new Date();
  const W = 1200, L = 0, R = W, rowH = 54, top = 46, H = top + rows.length * rowH + 10;
  const x = d => L + (new Date(d) - t0) / (t1 - t0) * (R - L);
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'path__svg', role: 'group', 'aria-label': 'Timeline of studies, jobs and projects from 2023 to 2027' }, box);
  for (let y = 2024; y <= 2027; y++) {
    const xx = x(`${y}-01-01`);
    el('line', { x1: xx, x2: xx, y1: 26, y2: H, class: 'ax', 'stroke-dasharray': '2 6' }, svg);
    el('text', { x: xx + 8, y: 18, 'font-size': 14, 'font-weight': 700, opacity: .6 }, svg).textContent = y;
  }
  const nx = x(now);
  el('line', { x1: nx, x2: nx, y1: 26, y2: H, stroke: '#f2b84b', 'stroke-width': 1.5 }, svg);
  el('text', { x: nx + 8, y: 40, 'font-size': 12, 'font-weight': 700, fill: '#f2b84b' }, svg).textContent = 'now';

  const bars = rows.map((r, i) => {
    const g = el('g', { class: 'path__bar', tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': `${r.title}, ${r.when}` }, svg);
    const y = top + i * rowH, xs = x(r.from), xe = x(r.to || '2027-12-31');
    const w = Math.max(18, xe - xs);
    el('rect', { x: xs, y: y + 8, width: w, height: 30, rx: 15, fill: r.color, opacity: r.planned ? .28 : 1, stroke: r.planned ? r.color : 'none', 'stroke-dasharray': r.planned ? '5 5' : 'none', 'stroke-width': 1.5 }, g);
    const label = el('text', { y: y + 28, 'font-size': 15, 'font-weight': 700 }, g);
    label.textContent = r.short;
    // the label sits inside a long bar and beside a short one
    const inside = w > r.short.length * 8.4 + 30;
    label.setAttribute('x', inside ? xs + 16 : (xe + 12 > W - 200 ? xs - 12 : xe + 12));
    if (!inside && xe + 12 > W - 200) label.setAttribute('text-anchor', 'end');
    label.setAttribute('fill', inside && !r.planned ? '#0c1320' : '#f3ecdf');
    const pick = () => select(i);
    g.addEventListener('click', pick);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    return g;
  });
  function select(i) {
    bars.forEach((b, j) => { b.classList.toggle('is-on', i === j); b.setAttribute('aria-pressed', i === j); });
    if (!detail) return;
    const r = rows[i];
    detail.innerHTML = '';
    if (r.img) { const im = document.createElement('img'); im.src = r.img; im.alt = ''; detail.append(im); }
    const d = document.createElement('div');
    d.innerHTML = `<p class="kicker">${r.when}</p><h3>${r.title}</h3><p class="muted">${r.text}</p>`;
    detail.append(d);
    if (r.link) { const a = document.createElement('a'); a.className = 'btn btn--ghost'; a.href = r.link; a.textContent = r.cta || 'Open'; detail.append(a); }
    else detail.append(document.createElement('span'));
  }
  select(rows.findIndex(r => r.start) >= 0 ? rows.findIndex(r => r.start) : 0);
});

/* ---------------------------------------------------------------- results: bars */
document.querySelectorAll('[data-bars]').forEach(box => {
  const rows = data(box.dataset.bars); if (!rows) return;
  const W = Math.round(Math.min(720, Math.max(320, box.clientWidth || 720))), rowH = 74, H = rows.length * rowH, lx = 0, bx = 0, bw = W - 90;
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': rows.map(r => `${r.name}: ${r.label ?? r.value + '%'} ${r.metric}`).join('; ') }, box);
  rows.forEach((r, i) => {
    const y = i * rowH;
    el('text', { x: lx, y: y + 20, 'font-size': 16, 'font-weight': 700 }, svg).textContent = r.name;
    el('text', { x: lx, y: y + 38, 'font-size': 13, opacity: .6 }, svg).textContent = r.metric;
    el('rect', { x: bx, y: y + 48, width: bw, height: 10, rx: 5, fill: 'rgb(243 236 223 / .08)' }, svg);
    el('rect', { x: bx, y: y + 48, width: bw * r.value / 100, height: 10, rx: 5, fill: r.color || '#f2b84b', class: 'bar-in', style: `--d:${i * 0.12}s` }, svg);
    el('text', { x: W, y: y + 58, 'font-size': 30, 'text-anchor': 'end', 'font-family': 'Fraunces, serif' }, svg).textContent = r.label ?? `${r.value}%`;
  });
});

/* ---------------------------------------------------------------- skills: the seed head */
document.querySelectorAll('[data-seedhead]').forEach(box => {
  const areas = data(box.dataset.seedhead); if (!areas) return;
  const list = document.querySelector(box.dataset.list);
  const S = 640, c = S / 2, R = 250;
  const svg = el('svg', { viewBox: `0 0 ${S} ${S}`, class: 'seedhead__svg', role: 'img', 'aria-label': areas.map(a => `${a.name}: ${a.tools.map(t => t.name).join(', ')}`).join('. ') }, box);
  const defs = el('defs', {}, svg);
  const rg = el('radialGradient', { id: 'sh-glow' }, defs);
  el('stop', { offset: '0', 'stop-color': '#f2b84b', 'stop-opacity': .5 }, rg); el('stop', { offset: '1', 'stop-color': '#f2b84b', 'stop-opacity': 0 }, rg);
  el('circle', { cx: c, cy: c, r: 120, fill: 'url(#sh-glow)' }, svg);
  const all = areas.flatMap((a, ai) => a.tools.map(t => ({ ...t, ai })));
  const n = all.length;
  const spokes = el('g', {}, svg), tools = el('g', {}, svg);
  all.forEach((t, i) => {
    const ang = (i / n) * Math.PI * 2 - Math.PI / 2 + (t.ai * 0.06);
    const rr = R - (i % 2) * 46;
    const x = c + Math.cos(ang) * rr, y = c + Math.sin(ang) * rr;
    const col = areas[t.ai].color;
    const sp = el('line', { x1: c + Math.cos(ang) * 34, y1: c + Math.sin(ang) * 34, x2: x, y2: y, stroke: col, 'stroke-width': 1.2, opacity: .55, class: 'spoke', 'data-a': t.ai }, spokes);
    // a little parachute at the end of each spoke
    const g = el('g', { class: 'tool', 'data-a': t.ai, 'aria-hidden': 'true' }, tools);
    el('circle', { cx: x, cy: y, r: 24, fill: '#f3ecdf' }, g);
    if (t.icon) el('image', { href: t.icon, x: x - 15, y: y - 15, width: 30, height: 30 }, g);
    else el('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: '#0c1320' }, g).textContent = t.name.slice(0, 3);
    const lab = el('text', { x, y: y + (y > c ? 42 : -32), 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, opacity: .75 }, g);
    lab.textContent = t.name;
    el('title', {}, g).textContent = `${t.name} · ${areas[t.ai].name}`;
  });
  el('circle', { cx: c, cy: c, r: 30, fill: '#bfae80' }, svg);
  el('text', { x: c, y: c + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 800, fill: '#0c1320' }, svg).textContent = n;

  if (!list) return;
  areas.forEach((a, ai) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'area'; b.style.setProperty('--c', a.color); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = `<i></i><b>${a.name}</b><span>${a.tools.length}</span><small>${a.note}</small>`;
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      list.querySelectorAll('.area').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', on);
      svg.classList.toggle('has-area', on);
      svg.querySelectorAll('[data-a]').forEach(n => n.classList.toggle('is-area', on && +n.dataset.a === ai));
    });
    list.append(b);
  });
});
