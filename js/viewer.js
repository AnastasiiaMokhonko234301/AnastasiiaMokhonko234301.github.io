/* Selected work: one sticky screen for all projects. As you read down the list the characters of one picture
   rearrange into the next. The pointer shows the clean picture underneath. On a phone each project shows its own. */
import * as THREE from '../vendor/three.module.min.js';
import { GLSL, glyphAtlas, stage, quad, reduce } from './glyphs.js';

const FRAG = /* glsl */`
  varying vec2 vUv; uniform sampler2D tA, tB, tC; uniform vec2 uRes, uPtr; uniform float uCell, uMix, uReal, uTime, uLens;
  ${GLSL}
  void main(){
    vec2 px = vec2(vUv.x, 1. - vUv.y) * uRes, C = vec2(uCell, uCell * 1.375); float frag = dFdx(px.x), lod = max(0., log2(1600. / uRes.x * frag)), far = log2(1600. / uRes.x * uCell); cellSize(frag, C.x); vec2 id = floor(px / C), s = (id + .5) * C / uRes;
    float h = hash(id + 1.7), n = noise(id * .12);
    float m = step(h * .5 + n * .5, uMix * 1.02);
    if (uLens > 1. && step(distance((id + .5) * C, uPtr) + (h - .5) * uCell * 1.6, uLens) > .5 && uReal > .9) { gl_FragColor = vec4(textureLod(tC, px / uRes, lod).rgb, 1.); return; }
    if (step(s.x * .55 + h * .45, uReal * 1.02) > .5 && uReal > .001) { gl_FragColor = vec4(mix(textureLod(tA, px / uRes, lod).rgb, textureLod(tB, px / uRes, lod).rgb, m), 1.); return; }
    vec3 c = mix(textureLod(tA, s, far).rgb, textureLod(tB, s, far).rgb, m);
    float busy = smoothstep(0., .1, uMix) * smoothstep(1., .9, uMix);
    float k = luma(c) * .9 + (hash(id + floor(uTime * 14.)) - .5) * mix(.12, .9, busy);
    float g = glyph((px - id * C) / C, clamp(k, .05, .999));
    gl_FragColor = vec4(mix(c * .8, min(c * 1.2 + .05, 1.), g), 1.);
  }`;

const sheet = async src => {
  const im = new Image(); im.src = src; await im.decode();
  const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
};

const host = document.querySelector('[data-viewer]');
if (host && matchMedia('(min-width: 961px)').matches) start().catch(e => { console.warn('viewer:', e); document.documentElement.classList.add('no-viewer'); });

async function start() {
  const items = [...document.querySelectorAll('[data-view]')], cap = host.querySelector('[data-viewer-cap]');
  const st = stage(host.querySelector('canvas'), { dpr: 2 }), sheets = items.map(() => null);
  const get = i => sheets[i] ??= Promise.all(['.art__chars', '.art__clean'].map(q => sheet(items[i].querySelector(q).src)));
  const [atlas, [first, clean]] = await Promise.all([glyphAtlas(), get(0)]);
  const Q = quad(FRAG, { tA: { value: first }, tB: { value: first }, tC: { value: clean }, uPtr: { value: new THREE.Vector2(-999, -999) }, uLens: { value: 0 }, tAtlas: { value: atlas }, uRes: { value: new THREE.Vector2() }, uCell: { value: 9 }, uMix: { value: 1 }, uReal: { value: reduce ? 1 : 0 }, uTime: { value: 0 } });
  const u = Q.u;
  st.resize = () => { u.uRes.value.set(st.w, st.h); u.uCell.value = Math.max(7, st.w / 84); };
  let lens = 0; const box = host.querySelector('div');
  box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); u.uPtr.value.set(e.clientX - r.left, e.clientY - r.top); lens = Math.min(r.width, r.height) * .22; if (reduce) st.kick(); });
  box.addEventListener('pointerleave', () => { lens = 0; if (reduce) st.kick(); });
  let shown = 0, want = 0, clock = .5, switching = false;
  st.frame = dt => {
    u.uTime.value = st.t; clock += dt; u.uLens.value += (lens - u.uLens.value) * (dt ? Math.min(1, dt * 10) : 1);
    if (reduce) { u.uReal.value = 1; u.uMix.value = 1; }
    else { u.uMix.value = Math.min(1, clock / .55); u.uReal.value = Math.max(0, Math.min(1, (clock - .75) / .55)); }
    if (!switching && want !== shown && (reduce || clock > .5)) go(want);
    st.renderer.render(Q.scene, Q.cam);
  };
  async function go(i) {
    switching = true; const [t, c] = await get(i); u.tC.value = c;
    u.tA.value = u.tB.value; u.tB.value = t; shown = i; clock = 0; u.uMix.value = 0; u.uReal.value = 0; switching = false; st.kick();
  }
  const say = i => items[i].querySelector('.art__chars').alt;
  const pick = () => {
    const mid = innerHeight * .5; let best = 0, bd = 1e9;
    items.forEach((it, i) => { const r = it.getBoundingClientRect(), d = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0; if (d < bd) { bd = d; best = i; } });
    items.forEach((it, i) => it.classList.toggle('is-on', i === best));
    if (best !== want) { want = best; cap.textContent = say(best); st.kick(); }
  };
  addEventListener('scroll', pick, { passive: true }); st.fit(); pick();
  cap.textContent = say(want);
  host.classList.add('is-live');
  setTimeout(() => items.forEach((_, i) => get(i)), 1500);
}
