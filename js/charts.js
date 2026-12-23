/* Charts set in characters: the timeline (a row for each thing, one character a fortnight or so) and bars. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const data = id => JSON.parse(document.getElementById(id)?.textContent || 'null');
const colsIn = el => { const p = document.createElement('code'); p.textContent = '#'.repeat(40); p.style.cssText = 'font:inherit;position:absolute;visibility:hidden;white-space:pre'; el.append(p); const w = p.getBoundingClientRect().width / 40; p.remove(); return Math.max(10, Math.floor(el.clientWidth / w)); };
const onWidth = (el, fn) => { let w = 0; new ResizeObserver(() => { if (Math.abs(el.clientWidth - w) > 2) { w = el.clientWidth; fn(); } }).observe(el); document.fonts.ready.then(fn); };

document.querySelectorAll('[data-timeline]').forEach(box => {
  const rows = data(box.dataset.timeline), detail = document.querySelector(box.dataset.detail); if (!rows) return;
  const t0 = +new Date('2023-07-01'), t1 = +new Date('2027-12-31'), now = Math.min(t1, Date.now());
  box.innerHTML = '<div class="tl__head" aria-hidden="true"><span></span><pre></pre></div>' + rows.map((r, i) => `<button type="button" class="tl__row" aria-pressed="false" data-i="${i}"><span class="tl__name">${r.short}</span><span class="sr-only">, ${r.when}</span><pre aria-hidden="true"></pre></button>`).join('');
  const head = box.querySelector('.tl__head pre'), btns = [...box.querySelectorAll('.tl__row')];
  const draw = () => {
    const n = colsIn(head), at = d => Math.round((+d - t0) / (t1 - t0) * (n - 1)), cn = at(now);
    const h = Array(n).fill(' '); [2024, 2025, 2026, 2027].forEach(y => [...`${n < 44 ? String(y).slice(2) : y}`].forEach((c, k) => { h[at(new Date(`${y}-01-01`)) + k] = c; }));
    head.textContent = h.join('');
    btns.forEach((b, i) => {
      const r = rows[i], a = at(new Date(r.from)), z = r.to ? at(new Date(r.to)) : cn;
      let past = '', next = '', pre = '', post = '';
      for (let x = 0; x < n; x++) { const inn = x >= a && x <= z; const c = x === cn && !inn ? '|' : inn ? (x <= cn ? '#' : '-') : '.'; if (x < a) pre += c; else if (x > z) post += c; else if (x <= cn) past += c; else next += c; }
      b.querySelector('pre').innerHTML = `<i>${pre}</i><b>${past}</b><u>${next}</u><i>${post}</i>`;
    });
  };
  const pick = i => {
    btns.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); const r = rows[i];
    detail.innerHTML = `<p class="tl__when">${r.when}</p><div><h3>${r.title}</h3><p>${r.text}</p></div>${r.link ? `<a class="btn btn--line" href="${r.link}">${r.cta}</a>` : ''}`;
  };
  btns.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  onWidth(head, draw); pick(Math.max(0, rows.findIndex(r => r.start)));
});

/* <span data-meter="81"></span> and lists of bars from JSON */
const meters = [];
document.querySelectorAll('[data-bars]').forEach(box => {
  const rows = data(box.dataset.bars); if (!rows) return;
  box.innerHTML = rows.map(r => `<div class="bar"><p><b>${r.name}</b> <span>${r.metric}</span></p><strong>${r.label ?? r.value + '%'}</strong><span class="meter" data-meter="${r.value}"></span></div>`).join('');
});
document.querySelectorAll('[data-meter]').forEach(el => {
  const v = +el.dataset.meter / 100; el.setAttribute('aria-hidden', 'true'); let p = still ? 1 : 0;
  const draw = () => { const n = colsIn(el) - 2, f = Math.round(n * v * p); el.innerHTML = `[<b>${'#'.repeat(f)}</b><i>${'.'.repeat(n - f)}</i>]`; };
  onWidth(el, draw);
  if (!still) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); let t0; const s = t => { t0 ??= t; p = Math.min(1, (t - t0) / 900); p = 1 - (1 - p) ** 3; draw(); if (t - t0 < 900) requestAnimationFrame(s); }; requestAnimationFrame(s); }, { threshold: .6 }).observe(el);
});
