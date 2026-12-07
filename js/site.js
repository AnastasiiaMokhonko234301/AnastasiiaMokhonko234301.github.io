/* Shared behaviour for every page: the intro, the nav, scroll reveals, the shrinking hero,
   the section rail and the contact form. No library. */
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('js');

/* ---------------------------------------------------------------- intro: once a visit, skippable */
const intro = document.querySelector('.intro');
if (intro) {
  const seen = sessionStorage.getItem('am-intro');
  if (seen || reduce) { intro.remove(); root.classList.add('no-intro'); }
  else {
    document.body.style.overflow = 'hidden';
    const word = intro.querySelector('.intro__word');
    [...word.children].forEach((s, i) => { s.style.animationDelay = `${0.08 + i * 0.055}s`; });
    let gone = false;
    const out = () => {
      if (gone) return; gone = true;
      sessionStorage.setItem('am-intro', '1');
      intro.classList.add('is-out');
      document.body.style.overflow = '';
      window.dispatchEvent(new CustomEvent('intro:done'));
      setTimeout(() => intro.remove(), 950);
    };
    setTimeout(out, 1900);
    intro.addEventListener('click', out);
    addEventListener('keydown', out, { once: true });
  }
}

/* ---------------------------------------------------------------- nav */
const nav = document.querySelector('.nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 12);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const toggle = nav.querySelector('.nav__toggle');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  nav.querySelectorAll('.nav__links a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle?.setAttribute('aria-expanded', 'false'); }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); toggle?.setAttribute('aria-expanded', 'false'); toggle?.focus(); } });
}

/* ---------------------------------------------------------------- reveals */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('.rv, .rv-img, [data-in]').forEach(el => io.observe(el));

/* ---------------------------------------------------------------- the hero shrinks into a card as you scroll */
const stage = document.querySelector('.hero__stage');
if (stage && !reduce) {
  let raf = 0;
  const shrink = () => {
    raf = 0;
    const p = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.9)));
    stage.style.transform = `scale(${1 - p * 0.08}) translateY(${p * 2}%)`;
    stage.style.setProperty('--hero-r', `${p * 32}px`);
    stage.style.opacity = String(1 - p * 0.35);
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(shrink); }, { passive: true });
  shrink();
}

/* ---------------------------------------------------------------- rail: which section you are in */
const rail = document.querySelector('.rail');
if (rail) {
  const links = [...rail.querySelectorAll('a')];
  const secs = links.map(a => document.querySelector(a.getAttribute('href')));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = secs.indexOf(e.target);
    links.forEach((a, j) => { a.classList.toggle('is-on', j === i); if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && spy.observe(s));
}

/* ---------------------------------------------------------------- contact form (EmailJS, mail as the fallback) */
document.querySelectorAll('form[data-endpoint]').forEach(form => {
  const status = form.querySelector('[data-status]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll('[required]').forEach(f => {
      const err = form.querySelector(`#${f.id}-err`);
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      if (err) { err.hidden = !bad; if (bad) f.setAttribute('aria-describedby', err.id); else f.removeAttribute('aria-describedby'); } f.setAttribute('aria-invalid', bad); if (bad && ok) { f.focus(); ok = false; }
    });
    if (!ok) return;
    const btn = form.querySelector('[type=submit]'); btn.disabled = true; status.textContent = 'Sending…';
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) });
      if (!r.ok) throw new Error(r.status);
      form.reset(); status.textContent = 'Sent. I reply within a few days.';
    } catch {
      status.innerHTML = 'It did not go through. Write to <a class="link" href="mailto:mohonko.anastasia@gmail.com">mohonko.anastasia@gmail.com</a> instead.';
    } finally { btn.disabled = false; }
  });
});

/* ---------------------------------------------------------------- footer year */
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
