/* Shared behaviour for every page: menu, day and night, the command line and the contact form. */
const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const RESUME = 'https://raw.githubusercontent.com/AnastasiiaMokhonko234301/portfolio_projects/main/Resume_Anastasiia_Mokhonko.pdf';

/* ---- menu */
const nav = $('.nav'), toggle = $('.nav__toggle');
const menu = open => { nav.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', open); toggle.textContent = open ? 'Close' : 'Menu'; };
toggle?.addEventListener('click', () => menu(!nav.classList.contains('is-open')));
$$('.nav__links a').forEach(a => a.addEventListener('click', () => menu(false)));

/* ---- day and night */
const setTime = t => {
  root.dataset.time = t; try { localStorage.setItem('am-time', t); } catch {}
  $$('[data-time-toggle]').forEach(b => { b.textContent = t === 'night' ? 'Day' : 'Night'; b.setAttribute('aria-label', `Switch the garden to ${t === 'night' ? 'day' : 'night'}`); });
  $('meta[name=theme-color]')?.setAttribute('content', t === 'night' ? '#0f1630' : '#e6ecee');
  dispatchEvent(new Event('timechange'));
};
setTime(root.dataset.time || 'day');
$$('[data-time-toggle]').forEach(b => b.addEventListener('click', () => setTime(root.dataset.time === 'night' ? 'day' : 'night')));

/* ---- the creature, from buttons anywhere */
const pet = act => { const d = { act, done: false }; dispatchEvent(new CustomEvent('creature', { detail: d })); return d.done; };
$$('[data-act]').forEach(b => b.addEventListener('click', () => pet(b.dataset.act)));
$$('[data-pause]').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Play' : 'Pause'; dispatchEvent(new CustomEvent('stagepause', { detail: on })); }));

/* ---- command line: press / or use the button in the menu bar */
const PAGES = { home: 'index.html', work: 'work.html', krafton: 'krafton.html', vanderlande: 'internship.html', toolkit: 'toolkit.html', about: 'about.html', certificates: 'certificates.html', booth: 'booth.html', memes: 'memes.html', game: 'toolkit.html#meadow', contact: 'index.html#contact' };
const TRICKS = { wave: 'Wave', dance: 'Dance', jump: 'Jump', roll: 'Roll', cheer: 'Cheer', yes: 'Yes', no: 'No', eat: 'Eat', point: 'Point', sleep: 'Flop' };
const go = u => { shell.close(); location.href = u; };
const CMDS = {
  help: ['What you can type', () => Object.entries(CMDS).filter(([, c]) => c[0]).map(([n, c]) => `${n.padEnd(10)} ${c[0]}`).join('\n')],
  ls: ['List the pages', () => Object.keys(PAGES).join('  ')],
  open: ['Open a page: open work', a => { if (!PAGES[a]) return `There is no page called "${a || ''}". Type ls to see them.`; go(PAGES[a]); return `Opening ${a}.`; }],
  whoami: ['Who made this', () => 'Anastasiia Mokhonko, data science and AI, Amsterdam.\nInterning at KRAFTON. Graduating from BUas in 2027.'],
  resume: ['Open the resume (PDF)', () => { window.open(RESUME, '_blank', 'noopener'); return 'Opening the resume in a new tab.'; }],
  email: ['Write to Anastasiia', () => { location.href = 'mailto:mohonko.anastasia@gmail.com'; return 'mohonko.anastasia@gmail.com'; }],
  fluff: [`Ask the fluffy one for a trick: fluff dance`, a => { if (!TRICKS[a]) return `It knows: ${Object.keys(TRICKS).join(', ')}.`; return pet(TRICKS[a]) ? `It heard you: ${a}.` : 'It went home. Call it back with the button at the bottom of the page.'; }],
  cookie: ['Give the creature a cookie', () => { if (!pet('Eat')) return 'Nobody is here to eat it.'; let n = 1; try { n = +(localStorage.getItem('am-cookies') || 0) + 1; localStorage.setItem('am-cookies', n); } catch {} return `Crunch. That makes ${n}.`; }],
  orchids: ['How many orchids you have found', () => { let f = []; try { f = JSON.parse(localStorage.getItem('am-orchids') || '[]'); } catch {} return `${f.length} of 8${f.length ? ': ' + f.join(', ') : ''}.\nThere is one kind on each page. Press it to pick it.`; }],
  night: ['Turn the light off', () => { setTime('night'); return 'Night. Look up on the home page.'; }],
  day: ['Turn the light on', () => { setTime('day'); return 'Day.'; }],
  clear: ['Empty this window', () => { out.textContent = ''; return ''; }],
  exit: ['Close it (Esc works too)', () => { shell.close(); return ''; }],
  sudo: ['', () => 'Nice try. The garden has one gardener.'],
  hello: ['', () => { pet('Wave'); return 'Hello.'; }],
};
document.body.insertAdjacentHTML('beforeend', `<dialog class="shell" aria-label="Command line"><div class="shell__bar"><p>Type a command, or pick one</p><button type="button" class="btn btn--line" data-shell-close>Close</button></div>
<pre class="shell__out" role="log" aria-live="polite" tabindex="0"></pre>
<div class="shell__picks">${['help', 'open work', 'fluff dance', 'night', 'whoami'].map(c => `<button type="button" class="tag" data-run="${c}">${c}</button>`).join('')}</div>
<form class="shell__line"><label for="shell-in">&gt;</label><input id="shell-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Command"></form></dialog>`);
const shell = $('.shell'), out = $('.shell__out'), input = $('#shell-in'), past = []; let at = 0;
const run = line => {
  const [c, ...a] = line.trim().toLowerCase().split(/\s+/); if (!c) return;
  past.push(line); at = past.length;
  out.textContent += `> ${line}\n`;
  const r = CMDS[c] ? CMDS[c][1](a.join(' ')) : PAGES[c] ? CMDS.open[1](c) : TRICKS[c] ? CMDS.fluff[1](c) : `"${c}" is not a command here. Type help for the list.`;
  if (r) out.textContent += r + '\n\n'; out.scrollTop = out.scrollHeight;
};
const openShell = () => { if (shell.open) return; menu(false); if (!out.textContent) out.textContent = CMDS.help[1]() + '\n\n'; shell.show(); input.focus(); };
$$('[data-shell]').forEach(b => b.addEventListener('click', () => shell.open ? shell.close() : openShell()));
$('[data-shell-close]').addEventListener('click', () => shell.close());
$$('[data-run]').forEach(b => b.addEventListener('click', () => run(b.dataset.run)));
$('.shell__line').addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
input.addEventListener('keydown', e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); at = Math.max(0, Math.min(past.length, at + (e.key === 'ArrowUp' ? -1 : 1))); input.value = past[at] || ''; } });
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (shell.open) { shell.close(); $('[data-shell]')?.focus(); } else if (nav?.classList.contains('is-open')) { menu(false); toggle.focus(); } }
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); openShell(); }
});

/* ---- contact form (EmailJS, mail as the fallback). The creature reacts to how it goes. */
$$('form[data-endpoint]').forEach(form => {
  const status = $('[data-status]', form);
  form.addEventListener('submit', async e => {
    e.preventDefault(); let ok = true;
    $$('[required]', form).forEach(f => {
      const err = $(`#${f.id}-err`, form), bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      err.hidden = !bad; if (bad) f.setAttribute('aria-describedby', err.id); else f.removeAttribute('aria-describedby');
      f.setAttribute('aria-invalid', bad); if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) { pet('No'); return; }
    const btn = $('[type=submit]', form); btn.disabled = true; status.textContent = 'Sending…';
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) }); if (!r.ok) throw new Error(r.status);
      form.reset(); status.textContent = 'Sent. I reply within a few days.'; pet('Cheer');
    } catch {
      status.innerHTML = 'It did not go through. Write to <a href="mailto:mohonko.anastasia@gmail.com">mohonko.anastasia@gmail.com</a> instead.'; pet('No');
    } finally { btn.disabled = false; }
  });
});

$$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
