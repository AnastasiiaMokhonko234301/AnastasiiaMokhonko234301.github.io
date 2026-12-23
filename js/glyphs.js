/* The character engine: one row of glyphs drawn to a texture, ordered from light to heavy, and the
   GLSL that turns any colour into a character. The order follows the one in Anastasiia's own picture. */
import * as THREE from '../vendor/three.module.min.js';

export const RAMP = " .-:+=cosaexzZX0#8&%B@";
export const FONT = '"Martian Mono", ui-monospace, Menlo, monospace';
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isNight = () => document.documentElement.dataset.time === 'night';

/* resolves when the display face is ready, or after a short wait if the network is slow */
export const fontsReady = Promise.race([
  document.fonts.load(`700 40px ${FONT}`).catch(() => {}),
  new Promise(r => setTimeout(r, 2500)),
]);

let atlas;
export async function glyphAtlas() {
  if (atlas) return atlas;
  await fontsReady;
  const cw = 48, ch = 66, c = document.createElement('canvas');
  c.width = cw * RAMP.length; c.height = ch;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 50px ${FONT}`;
  [...RAMP].forEach((s, i) => {
    g.save(); g.beginPath(); g.rect(i * cw, 0, cw, ch); g.clip();
    const w = g.measureText(s).width, k = Math.min(1, (cw - 4) / w);
    g.translate((i + .5) * cw, ch / 2 + 2); g.scale(k, 1); g.fillText(s, 0, 0); g.restore();
  });
  atlas = new THREE.CanvasTexture(c);
  atlas.flipY = false; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.anisotropy = 4;
  return atlas;
}

export const GLSL = /* glsl */`
  uniform sampler2D tAtlas;
  const float GN = ${RAMP.length}.0;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.28 + noise(p*4.3+19.)*.17; }
  float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
  /* f: place inside the cell, 0..1 from the top left. k: 0..1 weight of the character */
  /* the level of detail comes from the size of the cell, so cell borders stay clean */
  float gLod = 0.;
  void cellSize(float frag, float w){ gLod = max(0., log2(48. * frag / w) - .4); }
  float glyph(vec2 f, float k){
    float i = clamp(floor(k * GN), 0., GN - 1.);
    vec2 uv = vec2((i + clamp(f.x, .02, .98)) / GN, f.y);
    return textureLod(tAtlas, uv, gLod).r;
  }`;

/* a renderer that fills its box, sleeps off screen and stops under reduced motion */
export function stage(canvas, { dpr = 1.5, alpha = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, dpr));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;         // colours are handled as they are in the pictures
  renderer.setClearColor(0, 0);
  const st = { renderer, w: 1, h: 1, visible: false, paused: false, frame: null, resize: null, t: 0 };
  const box = canvas.parentElement;
  let last = 0, raf = 0;
  const tick = now => {
    raf = 0;
    st.real = Math.min(1, (now - last) / 1000 || .016); last = now; const dt = Math.min(.05, st.real);
    if (!st.paused && !reduce) st.t += dt;
    st.frame?.(st.paused || reduce ? 0 : dt);
    if (st.visible && !st.paused && !reduce) raf = requestAnimationFrame(tick);
  };
  st.kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const fit = () => {
    const r = box.getBoundingClientRect(); if (!r.width || !r.height) return;
    st.w = r.width; st.h = r.height;
    renderer.setSize(st.w, st.h, false); st.resize?.(); st.kick();
  };
  new ResizeObserver(fit).observe(box);
  new IntersectionObserver(([e]) => { st.visible = e.isIntersecting; if (st.visible) st.kick(); }).observe(box);
  addEventListener('timechange', () => st.kick());
  st.fit = fit;
  return st;
}

export function quad(fragmentShader, uniforms) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms, fragmentShader, transparent: true, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return { scene, cam, mat, u: uniforms };
}

export const loadTex = url => new Promise((ok, no) => new THREE.TextureLoader().load(url, t => {
  t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true; ok(t);
}, undefined, no));
