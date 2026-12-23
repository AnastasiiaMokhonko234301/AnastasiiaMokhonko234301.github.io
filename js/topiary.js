/* The toolkit as a clipped tree: a ball of leaves in characters with the tools growing on it, one side per field.
   Drag to turn it; pick a field and it turns to face you. The list beside it carries the same content as text. */
const host = document.querySelector('[data-topiary]');
if (host) {
  const areas = JSON.parse(document.getElementById(host.dataset.topiary).textContent), list = document.querySelector(host.dataset.list);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = host.querySelector('canvas'), g = cv.getContext('2d');
  const TAU = Math.PI * 2, tools = [];
  areas.forEach((a, ai) => a.tools.forEach((name, i) => {
    const n = a.tools.length, lat = (n === 1 ? 0 : (i / (n - 1) - .5)) * 1.75, lon = ai / areas.length * TAU + (i % 2 ? .24 : -.24);
    tools.push({ name, ai, v: [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)] });
  }));
  const GREENS = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return `rgb(${28 + t * 172 | 0} ${44 + t * 168 | 0} ${22 + t * 66 | 0})`; });
  const R = ' .:-=+coaexZX0#8%B@';
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  let W = 0, H = 0, cw = 9, ch = 12.4, yaw = .35, pitch = .12, vy = .22, goal = null, on = -1, drag = null, seen = false, raf = 0, last = 0;
  const size = () => { const r = host.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); cw = Math.max(7, W / 66); ch = cw * 1.36; kick(); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

  function draw(t) {
    raf = 0; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (goal != null) { const d = ((goal - yaw + Math.PI) % TAU + TAU) % TAU - Math.PI; yaw += still ? d : d * Math.min(1, dt * 5); if (Math.abs(d) < .004) goal = null; }
    else if (!drag && on < 0 && !still) { yaw += vy * dt; vy += (.22 - vy) * Math.min(1, dt * 1.2); }
    g.clearRect(0, 0, W, H);
    const cx = W / 2, rad = Math.min(W * .46, H * .40), cy = rad + H * .02, base = cy + rad, sy = Math.sin(yaw), cyw = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const night = document.documentElement.dataset.time === 'night';
    g.font = `700 ${ch * .84}px "Martian Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const buckets = GREENS.map(() => []);
    for (let y = 0; y * ch < base + ch; y++) for (let x = 0; x * cw < W; x++) {
      const px = (x + .5) * cw, py = (y + .5) * ch; let nx = (px - cx) / rad, ny = (py - cy) / rad; const rr = nx * nx + ny * ny; if (rr > 1.04) continue;
      const nz = Math.sqrt(Math.max(0, 1 - rr));
      // back to the ball's own space, so the leaves turn with it
      const y1 = ny * cp - nz * sp, z1 = ny * sp + nz * cp, x2 = nx * cyw - z1 * sy, z2 = nx * sy + z1 * cyw;
      const lo = Math.floor(Math.atan2(x2, z2) * 11), la = Math.floor(Math.asin(Math.max(-1, Math.min(1, y1))) * 13), h = hash(lo, la);
      if (rr > .93 && h < .45) continue;
      const light = Math.max(0, -nx * .45 - ny * .62 + nz * .62), v = Math.max(0, Math.min(.999, light * .72 + h * .34 - .02));
      buckets[v * GREENS.length | 0].push(px, py, R[Math.max(1, Math.min(R.length - 1, (v * .8 + hash(la, lo) * .2) * R.length | 0))]);
    }
    buckets.forEach((b, i) => { g.fillStyle = GREENS[i]; for (let k = 0; k < b.length; k += 3) g.fillText(b[k + 2], b[k], b[k + 1]); });
    // trunk and pot
    const rows = Math.floor((H - base) / ch); g.fillStyle = night ? '#a98a74' : '#7b4a33';
    const pot = Math.max(3, Math.round(rows * .62)), mid = Math.round(cx / cw - .5);
    for (let y = 0; y < rows; y++) {
      const py = base + (y + .5) * ch, p = y - (rows - pot);
      if (p < 0) { for (let x = -1; x <= 1; x++) g.fillText('H|H'[x + 1], (mid + x + .5) * cw, py); continue; }
      const half = p === 0 ? 11 : Math.round(9 - p / pot * 3);
      for (let x = -half; x <= half; x++) g.fillText(p === 0 ? '=' : Math.abs(x) === half ? (x < 0 ? '\\' : '/') : p === pot - 1 ? '_' : '%#8&'[(x * 7 + p * 3 + 400) % 4], (mid + x + .5) * cw, py);
    }
    // tools
    const fs = Math.max(11.5, Math.min(16, W / 38));
    tools.map(o => { const [x, y, z] = o.v, x1 = x * cyw + z * sy, z1 = -x * sy + z * cyw, y2 = y * cp + z1 * sp, z2 = -y * sp + z1 * cp; return { o, x: cx + x1 * rad * .93, y: cy + y2 * rad * .93, z: z2 }; }).filter(p => p.z > .12).sort((a, b) => a.z - b.z).forEach(p => {
      const lit = on < 0 || on === p.o.ai, s = fs * (.72 + p.z * .34); g.font = `700 ${s}px "Martian Mono", monospace`;
      const w = g.measureText(p.o.name).width + s * 1.1, h = s * 1.95, x = Math.max(w / 2, Math.min(W - w / 2, p.x)); g.globalAlpha = lit ? Math.min(1, p.z * 3) : 0;
      g.fillStyle = lit && on >= 0 ? '#e8622c' : '#f4f7f5'; g.fillRect(x - w / 2, p.y - h / 2, w, h); g.fillStyle = '#16200f'; g.fillText(p.o.name, x, p.y + 1); g.globalAlpha = 1;
    });
    if (seen && (!still || goal != null)) kick();
  }
  new ResizeObserver(size).observe(host); document.fonts.ready.then(kick);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }).observe(host);
  addEventListener('timechange', kick);
  host.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; goal = null; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; yaw += dx * .008; vy = dx * .4; if (e.pointerType === 'mouse') pitch = Math.max(-.6, Math.min(.6, pitch + dy * .005)); kick(); });
  ['pointerup', 'pointercancel'].forEach(n => host.addEventListener(n, () => { drag = null; }));

  list.innerHTML = areas.map((a, i) => `<li><button type="button" class="area" aria-pressed="false" data-i="${i}"><b>${a.name}</b><span>${a.note}</span><em>${a.tools.join(', ')}</em></button></li>`).join('');
  const btns = [...list.querySelectorAll('.area')];
  btns.forEach((b, i) => b.addEventListener('click', () => { on = on === i ? -1 : i; btns.forEach((x, j) => x.setAttribute('aria-pressed', j === on)); if (on >= 0) goal = -i / areas.length * TAU; kick(); }));
}
