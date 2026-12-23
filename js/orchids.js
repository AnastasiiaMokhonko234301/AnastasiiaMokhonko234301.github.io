/* Orchids, one kind on each page, drawn in characters. They grow when you reach them, sway a little, and count when
   you pick them. Whoever finds all eight gets a rain of petals, and the creature gets a flower to wear. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, RAMP = '.-:+=cosaexzZX0#8&%B@';
export const KINDS = {
  phalaenopsis: ['Moth orchid', 'Phalaenopsis', 'One spike can stay in flower for months.', 'index.html#now', 'Home'],
  oncidium: ['Dancing lady', 'Oncidium', 'Every flower is a yellow skirt.', 'work.html', 'Work'],
  cattleya: ['Corsage orchid', 'Cattleya', 'The big ruffled one people used to pin on a coat.', 'krafton.html#how-h', 'KRAFTON'],
  cymbidium: ['Boat orchid', 'Cymbidium', 'Named after a boat, for the shape of its lip.', 'internship.html#flow-h', 'Vanderlande'],
  vanda: ['Blue orchid', 'Vanda', 'It grows on trees, with its roots in the air.', 'toolkit.html#meadow', 'Toolkit'],
  bee: ['Bee orchid', 'Ophrys apifera', 'It dresses up as a bee, and it grows wild in the Netherlands.', 'about.html#val-h', 'About'],
  slipper: ['Slipper orchid', 'Paphiopedilum', 'Insects fall in the pouch and leave by the back, with pollen.', 'certificates.html#picks-h', 'Certificates'],
  monkey: ['Monkey orchid', 'Dracula simia', 'Yes, that is a face. It is said to smell of oranges.', 'memes.html', 'Memes'],
};
const TOTAL = Object.keys(KINDS).length;
export const found = () => { try { return JSON.parse(localStorage.getItem('am-orchids') || '[]').filter(k => KINDS[k]); } catch { return []; } };
export const missing = () => Object.keys(KINDS).find(k => !found().includes(k));
const count = () => document.querySelectorAll('[data-orchid-count]').forEach(e => { e.textContent = `${found().length} of ${TOTAL}`; });

function plant(btn) {
  const kind = btn.dataset.orchid, [name, latin, fact] = KINDS[kind], cv = btn.querySelector('canvas'), g = cv.getContext('2d'), note = btn.parentElement.querySelector('.orchid__note');
  let cells = [], w = 0, h = 0, cw = 0, ch = 0, grown = still ? 9 : 0, seen = false, raf = 0, last = 0, t = 0, push = 0, tick = 0;
  const img = new Image(); img.src = `resources/orchids/${kind}.webp`;
  btn.setAttribute('aria-label', `Pick the orchid: ${name}`);
  const fit = () => {
    if (!img.naturalWidth || !cv.clientWidth) return;
    w = cv.clientWidth; h = cv.clientHeight; const k = Math.min(2, devicePixelRatio || 1); cv.width = w * k; cv.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    const cols = Math.max(24, Math.round(w / 4.6)), rows = Math.round(cols * (h / w) / 1.375); cw = w / cols; ch = h / rows;
    const s = document.createElement('canvas'); s.width = cols * 4; s.height = rows * 4; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(img, 0, 0, s.width, s.height);
    const o = document.createElement('canvas'); o.width = cols; o.height = rows; const p = o.getContext('2d', { willReadFrequently: true }); p.imageSmoothingQuality = 'high'; p.drawImage(s, 0, 0, cols, rows); const d = p.getImageData(0, 0, cols, rows).data; cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4; if (d[i + 3] < 110) continue; const [r, gg, b] = [d[i], d[i + 1], d[i + 2]], l = (r * .299 + gg * .587 + b * .114) / 255, rnd = Math.abs(Math.sin(x * 12.9 + y * 78.2) * 43758.5) % 1;
      cells.push({ x, y, r: rnd, at: (1 - y / rows) * .8 + rnd * .2, c: Math.min(RAMP.length - 1, Math.floor((l * .92 + rnd * .1) * RAMP.length)), lo: `rgb(${r * .88} ${gg * .88} ${b * .88})`, hi: `rgb(${Math.min(255, r * 1.14 + 10)} ${Math.min(255, gg * 1.14 + 10)} ${Math.min(255, b * 1.14 + 10)})`, up: 1 - y / rows });
    }
    draw();
  };
  function draw() {
    g.clearRect(0, 0, w, h); g.font = `700 ${ch * .86}px "Martian Mono", ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const c of cells) {
      const age = (grown - c.at) * 5; if (age < 0) continue; const bend = (Math.sin(t * 1.1 + c.y * .05) * .5 + push * 2.4) * c.up * c.up * cw * 1.6, X = c.x * cw + bend, Y = c.y * ch;
      if (age > .6) { g.fillStyle = c.lo; g.fillRect(X, Y, cw + .6, ch + .6); }
      g.fillStyle = c.hi; g.fillText(RAMP[age > 1 ? (c.r > .97 ? (c.c + tick) % RAMP.length : c.c) : Math.floor(c.c * age)], X + cw / 2, Y + ch * .56, cw * 1.1);
    }
  }
  const step = now => { raf = seen ? requestAnimationFrame(step) : 0; if (now - last < 62) return; const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt; tick++; grown = Math.min(2, grown + dt * .62); push *= .9; draw(); };
  img.onload = () => { fit(); document.fonts.ready.then(fit); }; new ResizeObserver(fit).observe(cv);
  if (!still) { new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(step); } }, { threshold: .15 }).observe(btn);
    btn.addEventListener('pointermove', e => { push = Math.max(-1, Math.min(1, push + e.movementX / 90)); }); }
  const mark = () => btn.classList.toggle('is-found', found().includes(kind)); mark();
  btn.addEventListener('click', () => {
    const f = found(), fresh = !f.includes(kind); if (fresh) { f.push(kind); try { localStorage.setItem('am-orchids', JSON.stringify(f)); } catch {} }
    note.innerHTML = `<b>${name}</b> <i>${latin}</i><br>${fact}<br><span>${f.length} of ${TOTAL} orchids found</span>`; note.classList.add('is-on'); clearTimeout(btn._t); btn._t = setTimeout(() => note.classList.remove('is-on'), 7000);
    push = 1; mark(); count(); const r = btn.getBoundingClientRect(), all = f.length >= TOTAL;
    petals(all && fresh ? 130 : 16, all && fresh ? null : [r.left + r.width / 2, r.top + r.height * .3]);
    dispatchEvent(new CustomEvent('orchid', { detail: { kind, name, fresh, found: f.length, of: TOTAL } })); dispatchEvent(new CustomEvent('creature', { detail: { act: all && fresh ? 'Dance' : 'Cheer', done: false } }));
  });
}

/* petals made of characters. From one point, or from the whole sky */
export function petals(n = 16, from = null) {
  if (still) return;
  const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.className = 'petals'; c.setAttribute('aria-hidden', 'true'); c.width = W * k; c.height = H * k; document.body.append(c); const g = c.getContext('2d'); g.scale(k, k); g.textAlign = 'center';
  const P = Array.from({ length: n }, (_, i) => ({ x: from ? from[0] : Math.random() * W, y: from ? from[1] : -30 - Math.random() * H * .8, vx: (Math.random() - .5) * (from ? 260 : 50), vy: from ? -120 - Math.random() * 180 : 60 + Math.random() * 80, a: Math.random() * 6, s: 13 + Math.random() * 12, c: '@&%8#o'[i % 6], f: ['#e8622c', '#f2a7cf', '#ffd23a', '#8f86f0', '#c81f6e', '#ffffff'][i % 6] }));
  let last = performance.now(), age = 0; const life = from ? 1.7 : 7;
  const step = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; age += dt; g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, (life - age) * 2); for (const p of P) { p.vy += (from ? 330 : 6) * dt; p.x += (p.vx + Math.sin(age * 2 + p.a) * 36) * dt; p.y += p.vy * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.a + age * 1.6); g.font = `800 ${p.s}px "Martian Mono", monospace`; g.lineWidth = 2.5; g.strokeStyle = 'rgb(22 32 15 / .55)'; g.strokeText(p.c, 0, 0); g.fillStyle = p.f; g.fillText(p.c, 0, 0); g.restore(); } if (age < life) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}
document.querySelectorAll('.orchid').forEach(plant); count();
