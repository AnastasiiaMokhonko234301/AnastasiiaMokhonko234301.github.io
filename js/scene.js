/* The garden: Anastasiia's picture, redrawn live in characters. Three sizes of character, as in the original:
   coarse for the garden, finer for the figure, finest for the face. The creature stands in the same garden and
   can walk behind her. The pointer is a lens: under it the characters get smaller, then turn into the picture. */
import * as THREE from '../vendor/three.module.min.js';
import { GLSL, FONT, RAMP, fontsReady, glyphAtlas, stage, quad, loadTex, reduce, isNight } from './glyphs.js';
import { makeCreature, lights } from './creature.js';

const FRAG = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tPlate, tMask, tPet, tName;
  uniform vec2 uRes, uImg, uOff, uPtr;
  uniform float uCell, uFine, uLens, uTime, uNight, uIntro, uMelt;
  uniform vec4 uRip, uShade;
  uniform float uCafe;   /* 1 on the about page: the creature stands in front, and the mask's green holds the lights, not the sky */
  uniform vec3 uSky;
  ${GLSL}
  vec2 im(vec2 p){ return clamp((p - uOff) / uImg, .001, .999); }
  /* what is at a point: x figure, y face, z creature, w name */
  vec4 what(vec2 p){
    vec3 m = texture2D(tMask, im(p)).rgb;
    vec2 s = p / uRes;
    float bot = texture2D(tPet, vec2(s.x, 1. - s.y)).a * (1. - step(.5, m.r) * (1. - uCafe));
    float nm = texture2D(tName, s).r * step(.5, m.g) * (1. - step(.3, m.r)) * (1. - step(.5, bot));
    return vec4(m.r * (1. - uCafe * step(.5, bot)), mix(m.b, 1., uCafe * step(.5, bot)), bot, nm);
  }
  vec3 colour(vec2 p, out float sky){
    vec2 u = im(p), s = p / uRes;
    vec3 c = texture2D(tPlate, u).rgb, m = texture2D(tMask, u).rgb;
    sky = m.g * (1. - m.r) * (1. - uCafe);
    vec4 w = what(p);
    float cl = smoothstep(.5, .82, fbm(vec2(u.x * 3.2 - uTime * .018, u.y * 8.)));
    c = mix(c, vec3(.86, .93, .98), cl * .42 * sky * (1. - uNight));
    /* after dark: the light goes, stars and a moon come up, she keeps a little of the day */
    vec3 dark = c * vec3(.20, .24, .46) + vec3(.012, .016, .05);
    dark = mix(dark, vec3(.035, .05, .14) + vec3(.03, .05, .10) * u.y, sky);
    dark = mix(dark, c * vec3(.62, .60, .82), max(m.r, 0.));
    float moon = smoothstep(.052, .045, length((p - uRes * vec2(.86, .13)) / uImg.y));
    dark = mix(dark, vec3(.93, .92, .80) - .2 * noise(u * 60.), moon * sky);
    /* after dark on the café street the sign and the windows are lit */
    float lamp = m.g * uCafe, glow = uCafe * exp(-pow(length((u - vec2(.84, .245)) * vec2(1.25, 1.)) / .26, 2.));
    dark += c * vec3(1., .66, .28) * glow * .55 + lamp * (c * vec3(1.05, .88, .55) + vec3(.16, .09, .0) * (.8 + .2 * sin(uTime * 1.7 + u.x * 40.)));
    c = mix(c, dark, uNight);
    c *= 1. - .42 * uShade.w * smoothstep(1., .1, length((p - uShade.xy) / vec2(uShade.z, uShade.z * .2)));
    vec4 r = texture2D(tPet, vec2(s.x, 1. - s.y));
    vec3 rc = pow(max(r.rgb / max(r.a, .001), 0.), vec3(.4545));
    c = mix(c, rc * mix(vec3(1.), vec3(.62, .62, .9), uNight), w.z);
    c = mix(c, vec3(.985, .99, 1.), smoothstep(.35, .65, w.w));
    return c;
  }
  void main(){
    vec2 px = vec2(vUv.x, 1. - vUv.y) * uRes;
    float grow = exp2(floor(uMelt * 3.2));
    vec2 B = vec2(uCell, uCell * 1.375) * grow;
    vec2 ci = floor(px / B), cc = (ci + .5) * B;
    /* the lens and the ripple of a click */
    float d = distance(px, uPtr), lens = 0.;
    float jag = (hash(floor(px / (B * .5))) - .5) * uCell * 1.6;
    if (uLens > 1.) lens = step(d + jag, uLens) + step(d + jag, uLens * .62);
    vec2 H = B * .5, hi = floor(px / H), hc = (hi + .5) * H;
    vec4 wb = what(cc), wh = what(hc);
    float lvl = 0.;
    if (max(max(wb.x, wh.x), max(max(wb.z, wh.z), wh.w)) > .4 || wb.w > .4) lvl = 1.;
    if (wh.y > .5 || (uFine > .5 && max(wb.w, wh.w) > .1)) lvl = 2.;
    lvl = min(lvl + lens, 3.);
    vec2 C = B / exp2(lvl); cellSize(dFdx(px.x), C.x); vec2 id = floor(px / C), c0 = (id + .5) * C;
    float sky; vec3 c = colour(c0, sky);
    if (lens > 1.5) { float q; gl_FragColor = vec4(colour(px, q), 1.); return; }

    /* the wind: characters in the garden turn over in gusts, the sky drifts slowly */
    vec4 w = what(c0);
    float still = max(max(w.x, w.z), w.w);
    float gust = noise(vec2(id.x * .06 - uTime * .9, id.y * .09));
    float leaf = (1. - sky) * (1. - still) * mix(1., smoothstep(.0, .06, c.g - max(c.r, c.b)), uCafe);
    float rate = mix(.35, 5. * smoothstep(.52, .8, gust), leaf) * (1. - still);
    float tick = floor(uTime * rate + hash(id) * 9.);
    float j = hash(id + tick * 1.7) - .5;
    c *= 1. + leaf * (gust - .5) * .34 * (1. - uNight * .5);
    float rd = distance(c0, uRip.xy), ring = smoothstep(uCell * 5., 0., abs(rd - uRip.z)) * uRip.w;
    j += ring * (hash(id + floor(uTime * 14.)) - .5) * 2.;
    c += ring * .16;

    float l = luma(c), k = pow(clamp(l * 1.04, 0., 1.), .85) * .93 + j * mix(.26, .16, still);
    if (sky > .5 && still < .4 && uNight > .5) k = step(.988, hash(id * 1.3)) * (.35 + .6 * hash(id + floor(uTime * 1.2))) + max(0., l - .3);
    if (w.w > .4) k = .82 + j * .3;
    float g = glyph((px - id * C) / C, clamp(k, .03, .999));
    float amt = lvl > 1.5 ? .35 : 1.;
    vec3 lo = c * mix(.80, .90, step(1.5, lvl)), hi2 = min(c * 1.30 + .05, 1.);
    if (w.w > .4) { lo = c * vec3(.80, .88, .97); hi2 = vec3(1.); }
    vec3 o = mix(lo, hi2, g * amt);
    if (sky > .5 && uNight > .5 && still < .4) o = mix(c, vec3(.95, .95, .82), g * smoothstep(.2, .5, k));

    /* arriving: cells land from the sky down. leaving: they get bigger */
    float y = c0.y / uRes.y, h = hash(id + 3.1);
    float land = smoothstep(0., .08, uIntro * 1.35 - (y * .75 + h * .45));
    vec3 blank = mix(uSky, uSky * 1.18, glyph((px - id * C) / C, hash(id + floor(uTime * 12.))));
    o = mix(blank, o, land);
    /* only the last rows let go, as a ragged edge; the picture itself never empties while it is on screen */
    float a = step(uMelt * .03, (1. - y) + (h - .5) * .04 * step(.001, uMelt));
    gl_FragColor = vec4(o * a, a);
  }`;

/* without WebGL the original picture stands in */
document.querySelectorAll('[data-garden]').forEach(host => start(host).catch(e => {
  console.warn('garden:', e); if (host.classList.contains('is-live')) return;
  const cv = host.querySelector('canvas'); cv.replaceWith(Object.assign(new Image(), { className: 'garden__flat', src: host.dataset.garden === 'portrait' ? 'resources/scene/about-plate.jpg' : 'resources/web/ascii-portrait-code.webp', alt: cv.getAttribute('aria-label') }));
}));

async function start(host) {
  const canvas = host.querySelector('canvas'), about = host.dataset.garden === 'portrait';
  const st = stage(canvas), dark = isNight();
  const [plate, mask, atlas] = await Promise.all([loadTex(`resources/scene/${about ? 'about' : 'portrait'}-plate.jpg`), loadTex(`resources/scene/${about ? 'about' : 'portrait'}-mask.png`), glyphAtlas()]);

  const nameC = document.createElement('canvas'), nameT = new THREE.CanvasTexture(nameC);
  nameT.flipY = false; nameT.generateMipmaps = false; nameT.minFilter = THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4 });
  const v2 = () => new THREE.Vector2();
  const Q = quad(FRAG, {
    tPlate: { value: plate }, tMask: { value: mask }, tPet: { value: rt.texture }, tName: { value: nameT }, tAtlas: { value: atlas },
    uRes: { value: v2() }, uImg: { value: v2() }, uOff: { value: v2() }, uPtr: { value: new THREE.Vector2(-999, -999) },
    uCell: { value: 10 }, uFine: { value: 0 }, uLens: { value: 0 }, uTime: { value: 0 }, uNight: { value: dark ? 1 : 0 }, uIntro: { value: reduce ? 1 : 0 }, uMelt: { value: 0 },
    uRip: { value: new THREE.Vector4(0, 0, 0, 0) }, uShade: { value: new THREE.Vector4(0, 0, 1, 0) }, uCafe: { value: about ? 1 : 0 }, uSky: { value: new THREE.Vector3(.27, .575, .885) },
  });
  const u = Q.u;

  /* the creature's own world: one unit is one pixel, so it can be placed on the picture */
  const world = new THREE.Scene(); lights(world);
  const cam = new THREE.PerspectiveCamera(26, 1, 1, 9000);
  let bot = null, botAt = about ? .852 : .62;

  const AR = about ? 4 / 3 : 2000 / 1117;
  st.resize = () => {
    const { w, h } = st, portrait = w / h < .95;
    let ih, iw, ox, oy;
    if (about) { iw = Math.max(w, h * AR); ih = iw / AR; ox = Math.min(0, Math.max(w - iw, w * .5 - iw * .665)); oy = h - ih; }   // her, the sign, and the table the creature stands on
    else {
      iw = Math.max(w, h * AR); ih = iw / AR;
      // on a phone she stands left of the middle and the creature gets the space on the right
      ox = portrait ? w * .40 - iw * .492 : (w - iw) / 2; oy = h - ih;
      if (!portrait) oy = Math.min(0, (h - ih) * .62);
      else {   // the text sits at the bottom of a phone, so both of them stand on top of it, not behind it
        const card = document.querySelector('.garden__card'); ih = Math.max(w / AR, h * .5, (h - (card ? card.offsetHeight + 14 : 0)) / .965); iw = ih * AR; ox = w * .31 - iw * .492; oy = 0;
      }
    }
    u.uRes.value.set(w, h); u.uImg.value.set(iw, ih); u.uOff.value.set(ox, oy);
    u.uCell.value = about ? Math.max(w < 500 ? 6.4 : 8, iw / 150) : Math.max(portrait ? 8 : 9, iw / 158);
    u.uFine.value = w < 760 ? 1 : 0;
    const pr = st.renderer.getPixelRatio() * .8;
    rt.setSize(Math.round(w * pr), Math.round(h * pr));
    cam.aspect = w / h; cam.position.set(w / 2, h / 2, h / 2 / Math.tan(cam.fov * Math.PI / 360)); cam.updateProjectionMatrix();
    drawName(w, h, ih, oy, portrait);
    place();
  };
  function place() {
    if (!bot) return;
    const { y: ih, x: iw } = u.uImg.value, s = ih * (about ? .22 : .34) / bot.height;
    bot.group.scale.setScalar(s); bot.speed = iw * .055;
    bot.x = bot.x || iw * botAt;
    bot.group.position.y = st.h - (u.uOff.value.y + ih * (about ? .965 : .955));
  }
  function drawName(w, h, ih, oy, portrait) {
    nameC.width = Math.round(w); nameC.height = Math.round(h);
    const g = nameC.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    const text = host.dataset.name;
    if (text) {
      const side = Math.max(16, w * .045), top = 60;
      g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = `800 100px ${FONT}`;
      const m = g.measureText(text), k = (w - side * 2) / m.width, size = 100 * k;
      g.font = `800 ${size}px ${FONT}`;
      const headTop = oy + ih * .31, cap = m.actualBoundingBoxAscent * k;
      // the foot of the letters goes just behind her head
      const base = portrait ? Math.max(top + cap + 40, headTop - h * .035) : Math.max(top + cap + h * .045, Math.min(headTop + cap * .22, h * .5));
      g.fillText(text, side - m.actualBoundingBoxLeft * -k * 0, base);
    }
    nameT.dispose(); nameT.needsUpdate = true;
  }

  st.frame = dt => {
    u.uTime.value = st.t;
    const want = isNight() ? 1 : 0, n = u.uNight;
    n.value = dt ? n.value + (want - n.value) * Math.min(1, dt * 3) : want;
    if (u.uIntro.value < 1) u.uIntro.value = Math.min(1, u.uIntro.value + (dt && st.real) / 1.7);
    const p = u.uRip.value; if (p.w > 0) { p.z += dt * st.w * .55; p.w = Math.max(0, p.w - dt * 1.1); }
    lens += (lensTo - lens) * (dt ? Math.min(1, dt * 10) : 1); u.uLens.value = lens;
    const R = st.renderer;
    if (bot) {
      bot.update(dt || 0);
      bot.group.position.x = u.uOff.value.x + bot.x;
      if (about) u.uShade.value.set(u.uOff.value.x + bot.x + u.uImg.value.x * .022, u.uOff.value.y + u.uImg.value.y * .966, u.uImg.value.x * .085, 1);
      R.setRenderTarget(rt); R.clear(); R.render(world, cam); R.setRenderTarget(null);
    }
    R.clear(); R.render(Q.scene, Q.cam);
  };

  /* pointer */
  let lens = 0, lensTo = 0, hide = 0;
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const see = e => {
    const [x, y] = at(e); u.uPtr.value.set(x, y); lensTo = Math.max(64, Math.min(st.w, st.h) * .13);
    if (bot) { const hx = u.uOff.value.x + bot.x, hy = st.h * .5; bot.look.x = Math.max(-1, Math.min(1, (x - hx) / st.w * 2.4)); bot.look.y = Math.max(-1, Math.min(1, (y - hy) / st.h * 1.6)); }
    clearTimeout(hide); if (e.pointerType !== 'mouse') hide = setTimeout(() => { lensTo = 0; st.kick(); }, 2600);
    if (reduce || st.paused) st.kick();
  };
  host.addEventListener('pointermove', see); host.addEventListener('pointerdown', see);
  host.addEventListener('pointerleave', () => { lensTo = 0; if (reduce || st.paused) st.kick(); });
  canvas.addEventListener('click', e => {
    const [x, y] = at(e); u.uRip.value.set(x, y, 0, reduce ? 0 : 1);
    if (!bot || reduce || st.paused) return;
    const iw = u.uImg.value.x, ox = u.uOff.value.x;
    const m = Math.min(60, st.w * .08);
    // on the about page it stays on the table
    bot.walkTo(about ? Math.max(iw * .56, Math.min(iw * .87, x - ox)) : Math.max(m, Math.min(st.w - m, x)) - ox);
  });

  /* the characters grow as you scroll on */
  if (host.dataset.garden === 'hero' && !reduce) {
    const track = host.parentElement;
    const melt = () => { const r = track.getBoundingClientRect(); u.uMelt.value = Math.max(0, Math.min(.9, (60 - r.top) / Math.max(1, r.height))); };
    addEventListener('scroll', melt, { passive: true }); melt();
  }

  st.fit(); host.classList.add('is-live');
  document.fonts.ready.then(() => st.fit());

  bot = await makeCreature({ side: 1 }); world.add(bot.group); place();
  bot.turn = about ? -.3 : -.12;
  if (!reduce && !about) { bot.x = st.w - u.uOff.value.x + 80; const iw = u.uImg.value.x; const stop = st.w / st.h < .95 ? st.w * .71 - u.uOff.value.x : iw * botAt; bot.yaw = -1.35; bot.walkTo(stop); let first = true; bot.onDone = () => { if (first) { first = false; bot.play('Wave'); } }; }
  else if (about || reduce) { bot.x = !about && st.w / st.h < .95 ? st.w * .71 - u.uOff.value.x : u.uImg.value.x * botAt; bot.yaw = bot.turn; if (about && !reduce) setTimeout(() => bot.play('Wave'), 1900); if (reduce) for (let i = 0; i < 20; i++) bot.update(.03); }
  st.kick();
  addEventListener('creature', e => { if (bot.play(e.detail.act)) { e.detail.done = true; st.kick(); } });
  addEventListener('stagepause', e => { st.paused = e.detail; st.kick(); });
}
