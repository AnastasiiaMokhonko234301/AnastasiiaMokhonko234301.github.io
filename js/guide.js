/* The guide: the creature lives at the bottom of the window. It runs after the pointer, says what a section is for,
   and opens a menu with every place you can go. It steps aside when it is already on the page as part of a scene. */
import { actor } from './stand.js';
import { reduce } from './glyphs.js';
import { KINDS, found, missing } from './orchids.js';

const W = () => document.documentElement.clientWidth;   // without the scrollbar
const mem = (s, k, v) => { try { if (v === undefined) return s.getItem(k); s.setItem(k, v); } catch { return null; } };
const here = location.pathname.split('/').pop() || 'index.html', $$ = (q, e = document) => [...e.querySelectorAll(q)];
const PAGES = [['index.html', 'Home', 'Back to the garden.'], ['work.html', 'Work', 'Ten projects, with the real output behind each picture.'], ['krafton.html', 'KRAFTON', 'The internship going on right now.'], ['internship.html', 'Vanderlande', 'A tool that writes files so people don’t have to.'], ['toolkit.html', 'Toolkit', '21 tools on one tree. There is a word game too.'], ['about.html', 'About', 'Who made all this, and how it was thought through.'], ['certificates.html', 'Certificates', 'Courses taken beside the degree.'], ['index.html#contact', 'Contact', 'Write a message. It will be read.'], ['booth.html', 'Booth', 'Turn your own picture into characters.']];
const TIPS = { now: 'What Anastasiia does now, and what comes next.', work: matchMedia('(min-width: 961px)').matches ? 'Read on, and the screen follows you. Move over the picture to look underneath.' : 'Touch a picture to look underneath.', path: 'Press a row to read about it.', meadow: 'A word game. I am not allowed to help.' };

const toggles = $$('[data-guide-toggle]'), off = () => mem(localStorage, 'am-guide') === 'off';
const label = () => toggles.forEach(b => { b.textContent = off() ? 'Call the guide' : 'Send the guide home'; });
label(); let guide = null;
toggles.forEach(b => b.addEventListener('click', () => { mem(localStorage, 'am-guide', off() ? 'on' : 'off'); label(); if (off()) guide?.leave(); else (guide ? guide.back() : boot()); }));
const boot = () => { guide = {}; make().then(g => { guide = g; if (off()) g.leave(); }).catch(e => { guide = null; document.querySelector('.pal')?.remove(); console.warn('guide:', e); }); };
if (!off()) (window.requestIdleCallback || (f => setTimeout(f, 600)))(boot, { timeout: 1800 });

async function make() {
  document.body.insertAdjacentHTML('beforeend', `<aside class="pal is-away" aria-label="Guide"><div class="pal__stage"><canvas aria-hidden="true"></canvas></div><button class="pal__body" type="button" aria-expanded="false" aria-controls="pal-menu" aria-label="Your guide. Open the menu"></button></aside>
<div class="pal__say" role="status" hidden></div><div class="pal__menu" id="pal-menu" role="dialog" aria-label="Where to?" hidden></div>`);
  const pal = document.querySelector('.pal'), body = pal.querySelector('.pal__body'), say = document.querySelector('.pal__say'), menu = document.querySelector('.pal__menu');
  const { st, bot } = await actor(pal.querySelector('canvas'), { cell: () => W() < 700 ? 3.6 : 4.2, dpr: 2, frame: (w, h) => ({ x: .3, y: 2.95, tall: 7.0 }) });
  const small = () => W() < 700, half = () => pal.offsetWidth / 2, unit = () => pal.offsetHeight / 7.0;
  const clamp = v => Math.max(half() * .62, Math.min(W() - half() * (W() < 700 ? 1 : .8), v));
  let x = clamp(+mem(sessionStorage, 'am-guide-x') || W() - 120), goal = x, running = false, idle = 0, asleep = false, away = true, open = false, gone = false, mx = x, my = 0, hush = 0, lean = .5;
  const edge = (b, k = .5) => Math.max(10, Math.min(W() - b - 10, x - b * k));
  const put = () => { pal.style.transform = `translate3d(${(x - half()).toFixed(1)}px,0,0)`; say.style.transform = `translate3d(${edge(say.offsetWidth, lean)}px,0,0)`; menu.style.transform = `translate3d(${edge(menu.offsetWidth)}px,0,0)`; };

  /* speaking */
  let sayT = 0, said = 0; const quiet = () => { say.hidden = true; };
  // as wide as its words, and leaning to the side where it covers the least text
  const fit = () => { say.style.width = ''; const r = document.createRange(); r.selectNodeContents(say); say.style.width = Math.ceil(r.getBoundingClientRect().width) + 30 + 'px'; };
  const TEXT = 'p, h1, h2, h3, li, dt, dd, b, span, strong, figcaption, pre, a, button, label, input, textarea';
  const place = () => {
    if (say.hidden) return; const w = say.offsetWidth, b = say.getBoundingClientRect(); let low = 1e9;
    for (const k of [.5, .7, .3, .88, .12]) {
      let n = 0; const l = edge(w, k); for (let i = 0; i <= 6; i++) for (const y of [b.top + 3, (b.top + b.bottom) / 2, b.bottom - 3]) if (document.elementsFromPoint(l + 2 + (w - 4) * i / 6, y).find(q => !q.closest('.pal,.pal__say,.pal__menu'))?.matches(TEXT)) n++;
      if (n < low) { low = n; lean = k; } if (!n) break;
    } put();
  };
  const speak = (html, ms = 5200) => { if (away || open || gone) return false; said = scrollY; say.innerHTML = html; say.hidden = false; fit(); place(); clearTimeout(sayT); sayT = setTimeout(quiet, ms); return true; };

  /* going somewhere, but not on top of words: take the nearest free spot along the bottom */
  const crowd = c => {
    let n = 0; const w = half() * .5, y0 = innerHeight - pal.offsetHeight * .7;
    for (const px of [c - w, c, c + w]) for (const py of [y0, y0 + pal.offsetHeight * .3, innerHeight - 8]) {
      const e = document.elementsFromPoint(px, py).find(q => !q.closest('.pal,.pal__say,.pal__menu')); if (!e) continue;
      if (e.closest('a, button, input, textarea, select, label')) n += 3; else if (e.matches('p, h1, h2, h3, li, dt, dd, b, span, strong, figcaption, pre')) n += 1;
    } return n;
  };
  const free = c => { let best = c, score = 1e9; for (const o of [0, 90, -90, 180, -180, 280, -280, 400, -400, 540, -540, 700, -700]) { const v = clamp(c + o), k = crowd(v) * 260 + Math.abs(v - c); if (k < score) { score = k; best = v; } if (score < 200) break; } return best; };
  const wake = () => { idle = 0; if (asleep) { asleep = false; bot.play('Idle'); } };
  const goTo = v => { if (reduce || open) return; aim = v; if (running || Math.abs(clamp(v) - spot) > (small() ? 60 : 130)) { spot = clamp(v); goal = free(spot); wake(); } };
  let aim = x, spot = x, rest = 0; const tidy = () => { clearTimeout(rest); rest = setTimeout(() => { if (open || away || gone || running) return; if (!reduce && crowd(x) > 0) { const v = free(clamp(aim)); if (crowd(v) < crowd(x) && Math.abs(v - x) > 30) { goal = v; return; } } duck(); }, 350); };
  // no free spot: it ducks and only peeks over the edge, so the words can be read
  const duck = () => pal.classList.toggle('is-low', !open && !running && crowd(x) > 0);
  st.before = dt => {
    if (!dt) return; const d = goal - x, far = Math.abs(d);
    if (far > 6) {
      if (!running) { running = true; pal.classList.remove('is-low'); bot.play('Running'); } bot.turn = Math.sign(d) * 1.25;
      x += Math.sign(d) * Math.min(far, Math.max(260, Math.min(1100, far * 2.6)) * dt); put();
    } else if (running) { running = false; bot.play('Idle'); bot.turn = 0; mem(sessionStorage, 'am-guide-x', Math.round(x)); duck(); place(); }
    bot.x = x / unit(); bot.speed = 420 / unit();
    if (!running) { bot.look.x = Math.max(-1, Math.min(1, (mx - x) / 420)); bot.look.y = Math.max(-1, Math.min(1, (my - innerHeight + 90) / 520)); }
    if (!open && !running) { idle += dt; if (idle > 38 && !asleep) { asleep = true; bot.play('Flop'); speak('z z z', 2600); } }
  };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; if (asleep) wake(); idle = 0; if (!say.hidden && !say.querySelector('a')) { const r = say.getBoundingClientRect(); if (mx > r.left && mx < r.right && my > r.top && my < r.bottom) quiet(); } if (e.target.closest?.('.pal,.pal__say,.pal__menu')) { goal = x; return; } goTo(mx + (mx > W() * .6 ? -1 : 1) * 96); }, { passive: true });
  addEventListener('pointerdown', e => { mx = e.clientX; my = e.clientY; wake(); if (e.pointerType !== 'mouse' && !e.target.closest('.pal,.pal__say,.pal__menu')) goTo(mx); if (open && !e.target.closest('.pal,.pal__menu')) shut(); }, { passive: true });
  addEventListener('scroll', () => { if (asleep) wake(); idle = 0; if (!say.hidden && Math.abs(scrollY - said) > innerHeight * (small() ? .2 : .45)) quiet(); tidy(); }, { passive: true });
  addEventListener('resize', () => { x = goal = spot = clamp(x); put(); tidy(); });
  addEventListener('creature', e => { if (away || gone) return; wake(); goal = x; running = false; bot.turn = 0; if (bot.play(e.detail.act)) e.detail.done = true; });
  addEventListener('orchid', e => { const { fresh, found: n, of, name } = e.detail; const m = missing(); if (fresh) speak(n === of ? 'All eight! This one is for me.' : `A ${name.toLowerCase()}! ${of - n} to go. Try <a href="${KINDS[m][3]}">${KINDS[m][4]}</a>.`, 8000); });

  /* the menu */
  const heads = () => $$('main section[aria-labelledby]').map(s => [s, document.getElementById(s.getAttribute('aria-labelledby'))]).filter(([, h]) => h).map(([s, h]) => [s, h.textContent.trim()]).map(([s, t], i) => [s, i ? t : 'Top of the page']).filter(([, t]) => t.length < 44).slice(0, 7);
  const build = () => {
    const f = found(), m = missing(), hs = heads();
    menu.innerHTML = `<p class="pal__q">Where to?</p>${hs.length > 1 ? `<h2>On this page</h2><ul>${hs.map(([, t], i) => `<li><button type="button" data-to="${i}"></button></li>`).join('')}</ul>` : ''}<h2>Other pages</h2><ul class="pal__two">${PAGES.filter(p => p[0] !== here).map(p => `<li><a href="${p[0]}">${p[1]}</a></li>`).join('')}</ul>
<p class="pal__orchids">Orchids: ${f.length} of ${Object.keys(KINDS).length}. ${m ? `One is waiting on <a href="${KINDS[m][3]}">${KINDS[m][4]}</a>.` : 'You found them all.'}</p><div class="row"><button class="btn" type="button" data-cookie>Give a cookie</button><button class="btn btn--line" type="button" data-trick>Do a trick</button><button class="btn btn--line" type="button" data-shut>Close</button></div>`;
    $$('[data-to]', menu).forEach((b, i) => { b.textContent = hs[i][1]; b.addEventListener('click', () => { shut(); bot.play('Point'); hs[i][0].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); const h = document.getElementById(hs[i][0].getAttribute('aria-labelledby')); h.tabIndex = -1; h.focus({ preventScroll: true }); speak('This way.', 1800); }); });
    menu.querySelector('[data-cookie]').addEventListener('click', () => { const n = (+mem(localStorage, 'am-cookies') || 0) + 1; mem(localStorage, 'am-cookies', n); shut(); bot.turn = 0; bot.play('Eat'); st.kick(); speak(n === 1 ? 'For me? Thank you.' : `Cookie number ${n}. I am counting.`, 3600); });
    let k = 0; const T = ['Roll', 'Dance', 'Jump', 'Wave', 'Cheer']; menu.querySelector('[data-trick]').addEventListener('click', () => { bot.turn = 0; bot.play(T[k++ % T.length]); st.kick(); });
    menu.querySelector('[data-shut]').addEventListener('click', () => { shut(); body.focus(); });
  };
  const shut = () => { open = false; menu.hidden = true; body.setAttribute('aria-expanded', false); tidy(); };
  body.addEventListener('click', () => { wake(); if (open) return shut(); quiet(); goal = x; build(); open = true; pal.classList.remove('is-low'); menu.hidden = false; put(); body.setAttribute('aria-expanded', true); bot.turn = 0; bot.play('Wave'); st.kick(); menu.querySelector('button, a').focus({ preventScroll: true }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { shut(); body.focus(); } });
  menu.addEventListener('focusout', e => { if (open && e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== body) shut(); });

  /* what is this? Said once for each section, and on the links in the menu bar */
  const told = new Set((mem(sessionStorage, 'am-guide-said') || '').split(',')), once = (k, t, ms) => { if (told.has(k) || performance.now() < hush) return; if (speak(t, ms)) { told.add(k); hush = performance.now() + 6000; mem(sessionStorage, 'am-guide-said', [...told].join(',')); bot.play('Point'); } };
  $$('.nav__links a').forEach(a => a.addEventListener('pointerenter', () => { const p = PAGES.find(q => q[0] === a.getAttribute('href')); if (p && p[0] !== here) speak(p[2], 2600); }));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && TIPS[e.target.id]) setTimeout(() => { const r = e.target.getBoundingClientRect(); if (r.top < innerHeight * .6 && r.bottom > innerHeight * .4) once(e.target.id, TIPS[e.target.id]); }, 900); }), { rootMargin: '-40% 0px -40% 0px' }); $$('main section[id]').forEach(s => io.observe(s));
  const next = document.querySelector('.next'); if (next) new IntersectionObserver(([e]) => { if (e.isIntersecting) once('next-' + here, `Shall we go on? <a href="${next.getAttribute('href')}">${next.querySelector('b').textContent}</a>`, 7000); }, { threshold: .6 }).observe(next);

  /* one creature at a time: when it stands in a scene, the guide is there */
  const scenes = $$('[data-garden], [data-creature]'), inView = new Set();
  const settle = () => { const want = gone || inView.size > 0; if (want === away) return; away = want; pal.classList.toggle('is-away', away); if (away) { quiet(); shut(); setTimeout(() => { if (away) st.paused = true; }, 500); } else { st.paused = false; st.kick(); if (!reduce && !told.has('hi')) setTimeout(() => once('hi', small() ? 'Hi! Press me to go anywhere.' : 'Hi, I’m the guide. Press me to go anywhere.', small() ? 3600 : 6000), 1200); tidy(); } };
  const so = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)); settle(); }, { threshold: .3 }); scenes.forEach(s => so.observe(s));
  st.fit(); if (reduce) for (let i = 0; i < 20; i++) bot.update(.03); put(); if (!scenes.length) settle(); 
  return { leave() { gone = true; settle(); }, back() { gone = false; settle(); } };
}
