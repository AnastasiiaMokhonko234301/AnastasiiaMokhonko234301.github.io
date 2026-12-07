/* The meadow: a word game in flowers. Each round hides one tool or field; its letters grow as flowers
   among a few strays. Pick them in order to spell it (a clue helps). A right word blooms and tells
   where the tool was used; a wrong one shakes and the flowers come back. Works with mouse, touch and keys. */
const box = document.querySelector('[data-meadow]');
if (box) {
  const rounds = JSON.parse(document.getElementById(box.dataset.meadow).textContent);
  const field = box.querySelector('.meadow__field');
  const slots = box.querySelector('.slots');
  const clue = box.querySelector('[data-clue]');
  const fact = box.querySelector('[data-fact]');
  const found = box.querySelector('.found');
  const done = box.querySelector('.meadow__done');
  const score = box.querySelector('[data-score]');
  const say = box.querySelector('[data-say]') || fact;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PETALS = ['#f3ecdf', '#f2b84b', '#e3876f', '#8fb3d9', '#9db58a'];
  let ri = 0, picked = [], word = '';

  const flowerSVG = (col, n) => {
    let p = '';
    for (let i = 0; i < n; i++) p += `<ellipse cx="38" cy="16" rx="9" ry="17" fill="${col}" transform="rotate(${(360 / n) * i} 38 38)" opacity=".95"/>`;
    return `<svg viewBox="0 0 76 76" aria-hidden="true"><g class="petals">${p}</g><circle cx="38" cy="38" r="15" fill="#f2b84b"/><circle cx="38" cy="38" r="15" fill="url(#mw-c)" opacity=".5"/></svg>`;
  };
  // one gradient for every flower centre
  document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="mw-c"><stop offset="0" stop-color="#fff6d8"/><stop offset="1" stop-color="#b4761a"/></radialGradient></defs></svg>');

  function layout(n) {
    // spread the flowers over the field without overlaps: a jittered grid
    const r = field.getBoundingClientRect(), cols = Math.max(4, Math.round(Math.sqrt(n * r.width / r.height))), rows = Math.ceil(n / cols);
    const cw = r.width / cols, ch = r.height / rows, cells = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push([x, y]);
    cells.sort(() => Math.random() - .5);
    return cells.slice(0, n).map(([x, y]) => [x * cw + (cw - 76) * (0.15 + Math.random() * 0.7), y * ch + (ch - 76) * (0.15 + Math.random() * 0.7)]);
  }

  function round() {
    const R = rounds[ri];
    word = R.word.toUpperCase(); picked = [];
    clue.textContent = R.clue;
    fact.textContent = ''; slots.className = 'slots';
    slots.innerHTML = [...word].map(() => '<span class="slot"></span>').join('');
    say.textContent = `${R.clue} ${word.length} letters.`;
    const strays = 'AEIRSTNOLDMCKU'.split('').sort(() => Math.random() - .5).slice(0, Math.max(4, 11 - word.length));
    const letters = [...word, ...strays].sort(() => Math.random() - .5);
    const pos = layout(letters.length);
    field.querySelectorAll('.flower').forEach(f => f.remove());
    letters.forEach((ch, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'flower' + (reduce ? '' : ' is-sway');
      b.style.setProperty('--x', `${pos[i][0]}px`); b.style.setProperty('--y', `${pos[i][1]}px`);
      b.style.setProperty('--rot', `${(Math.random() - .5) * 30}deg`); b.style.setProperty('--sd', `${-Math.random() * 4}s`);
      b.innerHTML = flowerSVG(PETALS[i % PETALS.length], 6 + (i % 3)) + `<b>${ch}</b>`;
      b.setAttribute('aria-label', `Flower ${ch}`);
      b.dataset.ch = ch;
      b.addEventListener('click', () => pick(b));
      field.append(b);
    });
  }

  function pick(b) {
    if (picked.length >= word.length || b.classList.contains('is-picked')) return;
    picked.push(b); b.classList.add('is-picked');
    const s = slots.children[picked.length - 1]; s.textContent = b.dataset.ch; s.classList.add('is-filled');
    if (picked.length === word.length) check();
  }
  function clear() {
    picked.forEach(b => b.classList.remove('is-picked')); picked = [];
    [...slots.children].forEach(s => { s.textContent = ''; s.classList.remove('is-filled'); });
    slots.className = 'slots';
  }
  function check() {
    const guess = picked.map(b => b.dataset.ch).join('');
    if (guess === word) {
      slots.classList.add('is-right');
      fact.textContent = rounds[ri].fact;
      field.querySelectorAll('.flower').forEach((f, i) => { f.classList.remove('is-picked'); setTimeout(() => f.classList.add('is-bloom'), i * 40); });
      const c = document.createElement('span'); c.className = 'chip'; c.innerHTML = `<i></i>${rounds[ri].word}`; found.append(c);
      score.textContent = found.children.length;
      setTimeout(next, 2600);
    } else {
      slots.classList.add('is-wrong');
      say.textContent = `Not quite: ${guess}. Try again.`;
      setTimeout(clear, 650);
    }
  }
  function next() {
    ri++;
    if (ri >= rounds.length) { done.hidden = false; field.querySelectorAll('.flower').forEach(f => f.tabIndex = -1); done.focus(); return; }
    round();
  }
  box.querySelector('[data-clear]').addEventListener('click', clear);
  box.querySelector('[data-skip]').addEventListener('click', () => { fact.textContent = `It was ${rounds[ri].word}. ${rounds[ri].fact}`; setTimeout(next, 2200); });
  box.querySelector('[data-hint]').addEventListener('click', () => {
    // pick the next right letter for you
    const need = word[picked.length]; if (!need) return;
    const f = [...field.querySelectorAll('.flower:not(.is-picked)')].find(x => x.dataset.ch === need);
    if (f) pick(f);
  });
  done.querySelector('[data-again]').addEventListener('click', () => { ri = 0; found.innerHTML = ''; score.textContent = 0; done.hidden = true; round(); });
  addEventListener('keydown', e => {
    if (!box.contains(document.activeElement) && !box.matches(':hover')) return;
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const ch = e.key.toUpperCase();
    if (e.key === 'Backspace') { const b = picked.pop(); if (b) { b.classList.remove('is-picked'); const s = slots.children[picked.length]; s.textContent = ''; s.classList.remove('is-filled'); } return; }
    if (!/^[A-Z]$/.test(ch)) return;
    const f = [...field.querySelectorAll('.flower:not(.is-picked)')].find(x => x.dataset.ch === ch);
    if (f) pick(f);
  });
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { round(); o.disconnect(); } }).observe(box);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { if (word) { const pos = layout(field.querySelectorAll('.flower').length); field.querySelectorAll('.flower').forEach((f, i) => { f.style.setProperty('--x', `${pos[i][0]}px`); f.style.setProperty('--y', `${pos[i][1]}px`); }); } }, 200); }).observe(field);
}
