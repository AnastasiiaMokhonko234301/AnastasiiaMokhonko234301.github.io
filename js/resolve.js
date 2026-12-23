/* Two small character effects without WebGL.
   img[data-ascii]: the picture arrives as characters and turns real when you reach it.
   .edge: the seam between two sections, grown from sparse to dense characters. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAMP = ' .-:+=cosaexzZX0#8&%B@';

export function paint(ctx, src, cols, rows, cw, ch, { lo = .72, hi = 1.22, ramp = RAMP, ink = null, paper = null, invert = false } = {}) {
  const s = document.createElement('canvas'); s.width = cols; s.height = rows;
  const g = s.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, cols, rows);
  const d = g.getImageData(0, 0, cols, rows).data, lines = [];
  ctx.font = `700 ${ch * .86}px "Martian Mono", ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (paper) { ctx.fillStyle = paper; ctx.fillRect(0, 0, cols * cw, rows * ch); }
  for (let y = 0; y < rows; y++) {
    let line = '';
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
      let l = (r * .299 + gg * .587 + b * .114) / 255; if (invert) l = 1 - l;
      const c = ramp[Math.min(ramp.length - 1, Math.floor(l * ramp.length))];
      if (!paper) { ctx.fillStyle = `rgb(${r * lo} ${gg * lo} ${b * lo})`; ctx.fillRect(x * cw, y * ch, cw + .5, ch + .5); }
      if (c !== ' ') { ctx.fillStyle = ink || `rgb(${r * hi + 14} ${gg * hi + 14} ${b * hi + 14})`; ctx.fillText(c, (x + .5) * cw, (y + .55) * ch, cw); }
      line += c;
    }
    lines.push(line);
  }
  return lines;
}

function resolve(img) {
  const box = img.parentElement, w = img.clientWidth, h = img.clientHeight; if (w < 40 || h < 40) return;   // not on show, nothing to draw
  const cw = Math.max(6, w / 64), cols = Math.round(w / cw), CW = w / cols, rows = Math.round(h / (CW * 1.35)), CH = h / rows, k = Math.min(2, devicePixelRatio || 1);
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.className = 'asc'; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = `left:${img.offsetLeft}px;top:${img.offsetTop}px;width:${w}px;height:${h}px`;
  const g = c.getContext('2d'); g.scale(k, k);
  // the picture as it is laid out (cover or contain), so the characters line up with it
  const t = document.createElement('canvas'); t.width = 480; t.height = Math.round(480 * h / w);
  const tg = t.getContext('2d'), cs = getComputedStyle(img), cover = cs.objectFit === 'cover', nr = img.naturalWidth / img.naturalHeight, tr = t.width / t.height;
  tg.fillStyle = '#f4f6f3'; tg.fillRect(0, 0, t.width, t.height);
  let dw = t.width, dh = t.height; if (cs.objectFit === 'cover' || cs.objectFit === 'contain') { if ((nr > tr) === cover) dw = dh * nr; else dh = dw / nr; }
  const [ox, oy] = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100);
  tg.drawImage(img, (t.width - dw) * ox, (t.height - dh) * oy, dw, dh);
  paint(g, t, cols, rows, CW, CH); box.append(c); img.classList.add('is-ready');
  const cells = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y, y / rows * .6 + Math.random() * .4]);
  cells.sort((a, b) => a[2] - b[2]);
  let t0 = 0, i = 0;
  const step = now => { t0 ||= now + 350; const p = Math.max(0, (now - t0) / 900); while (i < cells.length && cells[i][2] < p) { const [x, y] = cells[i++]; g.clearRect(x * CW - .5, y * CH - .5, CW + 1, CH + 1); } if (i < cells.length) requestAnimationFrame(step); else c.remove(); };
  requestAnimationFrame(step);
}
export const reveal = async img => { if (still) { img.classList.add('is-ready'); return; } if (!img.complete) await new Promise(r => { img.onload = img.onerror = r; }); if (img.naturalWidth) resolve(img); img.classList.add('is-ready'); };

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); reveal(e.target); } }), { threshold: .3 });
document.querySelectorAll('img[data-ascii]').forEach(i => io.observe(i));

/* ---- a drawn picture has a clean one underneath: the pointer looks through. The button under it opens the real output */
document.querySelectorAll('.art').forEach(a => {
  const top = a.querySelector('.art__chars'); let r = 0, to = 0, raf = 0;
  const step = () => { r += (to - r) * (still ? 1 : .22); top.style.setProperty('--r', r.toFixed(1) + 'px'); raf = Math.abs(to - r) > .5 ? requestAnimationFrame(step) : 0; if (!raf && !to) top.style.setProperty('--r', '0px'); }, go = v => { to = v; raf ||= requestAnimationFrame(step); };
  a.addEventListener('pointermove', e => { const b = a.getBoundingClientRect(); top.style.setProperty('--x', e.clientX - b.left + 'px'); top.style.setProperty('--y', e.clientY - b.top + 'px'); go(Math.min(b.width, b.height) * .22); });
  a.addEventListener('pointerleave', () => go(0));
});
document.querySelectorAll('[data-check]').forEach(b => b.addEventListener('click', () => {
  const box = b.closest('.look'), on = box.classList.toggle('is-real'), img = box.querySelector('.proof img'); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Back to the drawing' : b.dataset.check;
  if (on && img) { img.classList.remove('is-ready'); reveal(img); }
}));

/* ---- seams */
const edges = [...document.querySelectorAll('.edge')];
function grow() {
  edges.forEach((el, n) => {
    const probe = document.createElement('span'); probe.textContent = 'M'.repeat(50); probe.style.cssText = 'position:absolute;visibility:hidden'; el.firstElementChild.textContent = ''; el.firstElementChild.append(probe);
    const cols = Math.ceil(el.clientWidth / (probe.getBoundingClientRect().width / 50)) + 1; probe.remove();
    const rows = 6; let s = '', seed = 11 + n * 97; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wave = Array.from({ length: cols }, (_, x) => Math.sin(x * .09 + n * 2) * .8 + Math.sin(x * .23 + n) * .5);
    for (let y = 0; y < rows; y++) { for (let x = 0; x < cols; x++) { const k = (y + .6 + wave[x]) / rows + (rnd() - .5) * .34; s += k < .08 ? ' ' : RAMP[Math.max(1, Math.min(RAMP.length - 1, Math.floor(k * RAMP.length)))]; } s += '\n'; }
    el.firstElementChild.textContent = s;
  });
}
if (edges.length) { document.fonts.ready.then(grow); let w = innerWidth, t; addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(grow, 150); }); }
