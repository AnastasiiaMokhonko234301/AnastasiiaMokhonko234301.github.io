/* The creature on its own, in characters, on a clear ground: contact, not-found and booth pages.
   <div data-creature="Wave"><canvas></canvas></div>. Listens for "creature" events like the garden does. */
import * as THREE from '../vendor/three.module.min.js';
import { GLSL, glyphAtlas, stage, quad, reduce } from './glyphs.js';
import { makeCreature, lights } from './creature.js';

const FRAG = /* glsl */`
  varying vec2 vUv; uniform sampler2D tPet; uniform vec2 uRes, uPtr; uniform float uCell, uLens, uTime;
  ${GLSL}
  void main(){
    vec2 px = vec2(vUv.x, 1. - vUv.y) * uRes, C = vec2(uCell, uCell * 1.375);
    cellSize(dFdx(px.x), C.x); vec2 id = floor(px / C), s = (id + .5) * C / uRes;
    float lens = step(distance(px, uPtr) + (hash(id) - .5) * uCell * 2., uLens);
    vec2 q = lens > .5 ? px / uRes : s;
    vec4 r = texture2D(tPet, vec2(q.x, 1. - q.y));
    if (r.a < .5) { gl_FragColor = vec4(0.); return; }
    vec3 c = pow(max(r.rgb / r.a, 0.), vec3(.4545));
    if (lens > .5) { gl_FragColor = vec4(c, 1.); return; }
    float k = pow(luma(c), .8) * .92 + (hash(id + floor(uTime * .6 + hash(id) * 5.)) - .5) * .14;
    float g = glyph((px - id * C) / C, clamp(k, .12, .999));
    gl_FragColor = vec4(mix(c * .84, min(c * 1.22 + .06, 1.), g), 1.);
  }`;

/* a stage with the creature on it, drawn in characters. frame(w, h) says where the camera looks */
export async function actor(canvas, { cell = h => Math.max(5, Math.min(9, h / 62)), side = 1, frame = null, dpr = 1.5 } = {}) {
  const st = stage(canvas, { dpr }), [atlas, bot] = await Promise.all([glyphAtlas(), makeCreature({ side })]);
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4 });
  const Q = quad(FRAG, { tPet: { value: rt.texture }, tAtlas: { value: atlas }, uRes: { value: new THREE.Vector2() }, uPtr: { value: new THREE.Vector2(-999, -999) }, uCell: { value: 8 }, uLens: { value: 0 }, uTime: { value: 0 } });
  const world = new THREE.Scene(); lights(world); world.add(bot.group);
  const cam = new THREE.PerspectiveCamera(28, 1, .1, 200);
  st.resize = () => {
    const { w, h } = st, pr = st.renderer.getPixelRatio();
    rt.setSize(Math.round(w * pr), Math.round(h * pr)); Q.u.uRes.value.set(w, h); Q.u.uCell.value = cell(h);
    const f = frame ? frame(w, h) : { x: 1.35 * side, y: 2.75, tall: Math.max(7.1, 7.9 / (w / h)) }, d = f.tall / 2 / Math.tan(cam.fov * Math.PI / 360);
    cam.aspect = w / h; cam.position.set(f.x, f.y + .5, d); cam.lookAt(f.x, f.y, 0); cam.updateProjectionMatrix();
  };
  st.lensTo = 0;
  st.frame = dt => {
    Q.u.uTime.value = st.t; Q.u.uLens.value += (st.lensTo - Q.u.uLens.value) * (dt ? Math.min(1, dt * 10) : 1);
    st.before?.(dt); bot.update(dt); const R = st.renderer;
    R.setRenderTarget(rt); R.clear(); R.render(world, cam); R.setRenderTarget(null); R.clear(); R.render(Q.scene, Q.cam);
  };
  return { st, bot, u: Q.u };
}

document.querySelectorAll('[data-creature]').forEach(host => start(host).catch(e => { host.classList.add('is-flat'); console.warn('creature:', e); }));

async function start(host) {
  // asleep it is long and low, so the camera moves down and to the side
  const nap = host.dataset.creature === 'Flop', { st, bot, u } = await actor(host.querySelector('canvas'), nap ? { frame: (w, h) => ({ x: .1, y: 1.9, tall: Math.max(6.4, 8.6 / (w / h)) }) } : {});
  addEventListener('pointermove', e => {
    if (!st.visible) return;
    const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    bot.look.x = Math.max(-1, Math.min(1, (x - r.width * .35) / innerWidth * 2.4)); bot.look.y = Math.max(-1, Math.min(1, (y - r.height * .35) / innerHeight * 1.4));
    const over = x > 0 && y > 0 && x < r.width && y < r.height; st.lensTo = over ? Math.min(r.width, r.height) * .15 : 0;
    if (over) u.uPtr.value.set(x, y);
    if (reduce) st.kick();
  }, { passive: true });
  st.fit();
  if (reduce) for (let i = 0; i < 20; i++) bot.update(.03);
  else {
    let said = false;
    new IntersectionObserver(([e], o) => { if (e.isIntersecting && !said) { said = true; o.disconnect(); setTimeout(() => bot.play(host.dataset.creature || 'Wave'), 350); } }, { threshold: .4 }).observe(host);
    const tricks = ['Wave', 'Eat', 'Jump', 'Roll', 'Cheer', 'Dance']; let i = 0;
    host.addEventListener('click', () => bot.play(tricks[i++ % tricks.length]));
  }
  st.kick();
  addEventListener('creature', e => { if (bot.play(e.detail.act)) { e.detail.done = true; st.kick(); } });
}
