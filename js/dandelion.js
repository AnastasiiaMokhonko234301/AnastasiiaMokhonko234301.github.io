/* The dandelion on the landing page: a seed head built in three.js (MIT), every seed its own object.
   Drag across it (or press "Blow") and the seeds near the pointer let go and drift off on the wind; a few
   carry a word: the tools and fields Anastasiia works in. Press "Regrow" or wait, and the head fills again.
   It sleeps when it is off screen and stays still under reduced motion until you touch it. */
import * as THREE from '../vendor/three.module.min.js';

const host = document.querySelector('[data-dandelion]');
if (host) start(host).catch(err => console.warn('dandelion:', err));

async function start(host) {
  const canvas = host.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const words = (host.dataset.words || '').split('|').filter(Boolean);
  const countEl = document.querySelector('[data-seed-count]');
  const blowBtn = document.querySelector('[data-blow]');
  const regrowBtn = document.querySelector('[data-regrow]');
  const pauseBtn = document.querySelector('[data-pause]');
  let paused = false;

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch { return; }
  host.closest('.hero')?.classList.add('has-gl');
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0, 8.4);

  const paper = new THREE.Color('#f3ecdf'), pollen = new THREE.Color('#f2b84b');

  /* ---- the plant: a stem that bends, a receptacle, a soft glow behind it */
  const plant = new THREE.Group(); scene.add(plant);
  const head = new THREE.Group(); plant.add(head);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.9, -7.5, -0.6), new THREE.Vector3(0.55, -4.6, -0.3), new THREE.Vector3(0.12, -2.0, 0), new THREE.Vector3(0, -0.12, 0)]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.028, 8, false),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#6f8a5e') }));
  plant.add(stem);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfae80') }));
  head.add(core);

  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, .42], [.15, .3], [.35, .14], [.55, .06], [.75, .02], [1, 0]].forEach(([o, a]) => r.addColorStop(o, `rgba(242,196,110,${a})`));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true }));
  glow.scale.set(4.6, 4.6, 1); head.add(glow);

  /* ---- one seed, built once along +Y: the beak, the achene, the parachute of filaments */
  const BEAK = 1.18, TUFT = 0.34, FIL = 16;
  const pts = [];
  pts.push(0, 0.16, 0, 0, BEAK, 0);                                        // the beak
  for (let i = 0; i < FIL; i++) {                                           // the pappus, an open umbrella
    const a = (i / FIL) * Math.PI * 2, tilt = 0.95 + (i % 3) * 0.12;
    const dx = Math.cos(a) * Math.sin(tilt), dz = Math.sin(a) * Math.sin(tilt), dy = Math.cos(tilt);
    const L = TUFT * (0.85 + ((i * 7) % 5) * 0.06);
    pts.push(0, BEAK, 0, dx * L, BEAK + dy * L, dz * L);
  }
  const seedGeo = new THREE.BufferGeometry();
  seedGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const seedMat = new THREE.LineBasicMaterial({ color: paper, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
  const acheneGeo = new THREE.CylinderGeometry(0.012, 0.022, 0.16, 5); acheneGeo.translate(0, 0.08, 0);
  const acheneMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#9c8758') });

  /* ---- place the seeds on a sphere, leaving the underside where the stem joins */
  const N = innerWidth < 700 ? 170 : 230;
  const seeds = [];
  const up = new THREE.Vector3(0, 1, 0);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0, made = 0; made < N && i < N * 2; i++) {
    const y = 1 - (i / (N * 1.25 - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), t = golden * i;
    if (y < -0.78) continue;
    const dir = new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r).normalize();
    const g = new THREE.Group();
    g.add(new THREE.LineSegments(seedGeo, seedMat));
    g.add(new THREE.Mesh(acheneGeo, acheneMat));
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir);
    g.quaternion.copy(q);
    const jitter = 0.94 + Math.random() * 0.1; g.scale.setScalar(jitter);
    head.add(g);
    seeds.push({ g, dir, q, s: jitter, free: false, vel: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0, label: null, grow: 1 });
    made++;
  }
  const total = seeds.length;

  /* ---- dust and pollen drifting in the air */
  const dustN = 260, dustPos = new Float32Array(dustN * 3), dustSeed = new Float32Array(dustN);
  for (let i = 0; i < dustN; i++) { dustPos[i * 3] = (Math.random() - .5) * 18; dustPos[i * 3 + 1] = (Math.random() - .5) * 11; dustPos[i * 3 + 2] = (Math.random() - .5) * 6 - 1; dustSeed[i] = Math.random() * 100; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: pollen, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  /* ---- layout: the plant on the right on a wide screen, high in the middle on a phone */
  let W = 1, H = 1, narrow = false;
  function size() {
    const r = host.getBoundingClientRect(); W = r.width; H = r.height; narrow = W < 760;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    plant.position.set(narrow ? 0.42 : 2.2 * Math.min(1.25, camera.aspect / 1.6), narrow ? 1.02 : 0.55, 0);
    const s = narrow ? 0.56 : 1; plant.scale.setScalar(s);
  }
  size(); new ResizeObserver(size).observe(host);

  /* ---- pointer: the head leans to it; a press-and-drag blows */
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, down: false, has: false, px: 0, py: 0, vx: 0, vy: 0 };
  const tmp = new THREE.Vector3(), tip = new THREE.Vector3();
  function setPointer(e) {
    const r = host.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    pointer.vx = x - pointer.x; pointer.vy = y - pointer.y;
    pointer.x = x; pointer.y = y; pointer.nx = (x / W) * 2 - 1; pointer.ny = -(y / H) * 2 + 1; pointer.has = true;
  }
  canvas.addEventListener('pointermove', e => { setPointer(e); if (pointer.down) blowAt(pointer.x, pointer.y, 110, 0.55); wake(); });
  canvas.addEventListener('pointerdown', e => { if (paused) setPaused(false); setPointer(e); pointer.down = true; canvas.classList.add('is-blowing'); blowAt(pointer.x, pointer.y, 130, 0.9); wake(); });
  const up_ = () => { pointer.down = false; canvas.classList.remove('is-blowing'); };
  addEventListener('pointerup', up_); canvas.addEventListener('pointerleave', () => { pointer.has = false; up_(); });

  function screenOf(seed) {
    tip.set(0, BEAK, 0); seed.g.localToWorld(tip);
    tmp.copy(tip).project(camera);
    return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, z: tip.z };
  }
  function release(seed, push) {
    if (seed.free) return;
    seed.free = true; seed.life = 0;
    scene.attach(seed.g);                                   // keep its place in the world as it lets go
    const out = seed.dir.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
    seed.vel.copy(out).multiplyScalar(0.012 + Math.random() * 0.01).add(push || new THREE.Vector3(0.02, 0.012, 0));
    seed.spin.set((Math.random() - .5) * 0.02, (Math.random() - .5) * 0.03, (Math.random() - .5) * 0.02);
    if (words.length && labels.length < (narrow ? 3 : 6) && Math.random() < 0.28) addLabel(seed);
    updateCount();
  }
  function blowAt(x, y, radius, chance) {
    const dx = pointer.vx, dy = pointer.vy, len = Math.hypot(dx, dy) || 1;
    for (const s of seeds) {
      if (s.free || s.grow < 1) continue;
      const p = screenOf(s), d = Math.hypot(p.x - x, p.y - y);
      if (d < radius && Math.random() < chance) {
        const away = new THREE.Vector3((p.x - x) / radius, -(p.y - y) / radius, 0.2).multiplyScalar(0.018);
        away.add(new THREE.Vector3(dx / len, -dy / len, 0).multiplyScalar(0.02)).add(new THREE.Vector3(0.006, 0.01, 0));
        release(s, away);
      }
    }
  }
  function gust() {
    const attached = seeds.filter(s => !s.free && s.grow >= 1);
    attached.sort(() => Math.random() - .5).slice(0, Math.ceil(attached.length * 0.35))
      .forEach((s, i) => setTimeout(() => release(s, new THREE.Vector3(0.03 + Math.random() * .02, 0.012 + Math.random() * .015, (Math.random() - .5) * .01)), i * 12));
    wake();
  }
  function regrow() {
    for (const s of seeds) if (s.free) home(s);
    updateCount(); wake();
  }
  function home(s) {
    s.free = false; s.grow = 0; removeLabel(s);
    head.add(s.g); s.g.position.set(0, 0, 0); s.g.quaternion.copy(s.q); s.g.scale.setScalar(0.001);
    s.g.children[0].material = seedMat;
  }
  const setPaused = v => { paused = v; if (pauseBtn) { pauseBtn.setAttribute('aria-pressed', v); pauseBtn.textContent = v ? 'Play' : 'Pause'; } if (!v) wake(); };
  pauseBtn?.addEventListener('click', () => setPaused(!paused));
  blowBtn?.addEventListener('click', () => { setPaused(false); gust(); });
  regrowBtn?.addEventListener('click', () => { setPaused(false); regrow(); });

  /* ---- words that ride on a few seeds */
  const labels = []; let wi = Math.floor(Math.random() * words.length);
  function addLabel(seed) {
    const el = document.createElement('span'); el.className = 'seed-word'; el.textContent = words[wi++ % words.length];
    el.setAttribute('aria-hidden', 'true'); host.appendChild(el); seed.label = el; labels.push(seed);
  }
  function removeLabel(seed) {
    if (!seed.label) return; seed.label.remove(); seed.label = null;
    const i = labels.indexOf(seed); if (i >= 0) labels.splice(i, 1);
  }
  function updateCount() { if (countEl) countEl.textContent = seeds.filter(s => !s.free).length; }
  updateCount();

  /* ---- the loop */
  let regrowing = false, visible = true, raf = 0, last = performance.now(), idleT = 0, swayT = 0, lean = { x: 0, y: 0 };
  function frame(now) {
    raf = 0;
    const dt = Math.min(50, now - last) / 16.67; last = now;
    swayT += 0.008 * dt;

    // lean toward the pointer, sway on its own
    const tx = pointer.has ? pointer.ny * 0.14 : 0, ty = pointer.has ? pointer.nx * 0.28 : 0;
    lean.x += (tx - lean.x) * 0.04 * dt; lean.y += (ty - lean.y) * 0.04 * dt;
    plant.rotation.z = Math.sin(swayT) * 0.035 - lean.y * 0.12;
    head.rotation.y += (0.0016 + lean.y * 0.004) * dt;
    head.rotation.x = lean.x + Math.sin(swayT * 1.3) * 0.03;

    // now and then one seed goes by itself
    if (!reduce) { idleT += dt; if (idleT > 170) { idleT = 0; const a = seeds.filter(s => !s.free && s.grow >= 1); if (a.length > total * 0.3) release(a[(Math.random() * a.length) | 0]); } }

    let moving = false;
    for (const s of seeds) {
      if (s.grow < 1) { s.grow = Math.min(1, s.grow + 0.02 * dt); s.g.scale.setScalar(s.s * easeOut(s.grow)); moving = true; }
      if (!s.free) continue;
      moving = true; s.life += dt;
      const p = s.g.position;
      // wind: a drift to the right and up, with soft swirls
      s.vel.x += (0.004 + Math.sin(p.y * 0.8 + s.life * 0.02) * 0.0016) * 0.06 * dt;
      s.vel.y += (0.0022 + Math.cos(p.x * 0.6 + s.life * 0.017) * 0.0012) * 0.06 * dt;
      s.vel.z += Math.sin(s.life * 0.03 + p.x) * 0.00008 * dt;
      s.vel.multiplyScalar(Math.pow(0.985, dt));
      p.addScaledVector(s.vel, dt);
      // the parachute turns upright as it floats
      s.g.quaternion.slerp(UPRIGHT, 0.012 * dt);
      s.g.rotateY(s.spin.y * dt);
      if (s.label) {
        tmp.set(0, BEAK, 0); s.g.localToWorld(tmp); tmp.project(camera);
        s.label.style.transform = `translate(${((tmp.x + 1) / 2 * W).toFixed(1)}px, ${((1 - tmp.y) / 2 * H - 26).toFixed(1)}px) translate(-50%, -50%)`;
        s.label.style.opacity = String(Math.max(0, Math.min(1, s.life / 30, (420 - s.life) / 80)));
      }
      if (s.life > 520 || p.x > 14 || p.y > 9) home(s);   // gone off the screen: it grows back on the head
    }

    // dust drifts
    const a = dustGeo.attributes.position.array;
    for (let i = 0; i < dustN; i++) {
      a[i * 3] += (0.004 + Math.sin(now * 0.0003 + dustSeed[i]) * 0.002) * dt;
      a[i * 3 + 1] += Math.cos(now * 0.0002 + dustSeed[i]) * 0.002 * dt;
      if (a[i * 3] > 9) a[i * 3] = -9;
    }
    dustGeo.attributes.position.needsUpdate = true;

    if (!regrowing && seeds.filter(s => !s.free).length < total * 0.12) { regrowing = true; setTimeout(() => { regrow(); regrowing = false; }, 1800); }

    renderer.render(scene, camera);
    if (visible && !paused && (!reduce || moving || pointer.has)) raf = requestAnimationFrame(frame);
  }
  const UPRIGHT = new THREE.Quaternion();
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function wake() { if (!raf && visible && !paused) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) wake(); });

  // after the intro, a first breath so people see it moves
  const firstBreath = () => setTimeout(() => { if (!reduce) { const a = seeds.filter(s => !s.free); a.sort(() => Math.random() - .5).slice(0, 14).forEach((s, i) => setTimeout(() => release(s, new THREE.Vector3(0.03, 0.015, 0)), i * 60)); } }, 600);
  if (document.querySelector('.intro')) addEventListener('intro:done', firstBreath, { once: true }); else firstBreath();

  renderer.render(scene, camera);
  wake();
}
