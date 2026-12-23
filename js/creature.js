/* The pet: a long, fluffy white creature with ringed eyes and small dark claws. Built and animated here, no model file.
   The body is one soft tube from head to tail tip. Every move is a line for that tube to follow, plus what the arms do.
   The fur is a stack of shells: each layer sits a little further out and keeps fewer hairs than the one below. */
import * as THREE from '../vendor/three.module.min.js';

const VERT = /* glsl */`
  attribute float aShell, aLen; attribute vec3 aTint, aRest;
  uniform float uTime, uFur; uniform vec3 uWind;
  varying vec3 vN, vR, vTint; varying float vS;
  void main(){
    vS = aShell; vTint = aTint; vR = aRest;
    vec3 n = normalize(normal), p = position + n * uFur * aLen * aShell;
    vec4 w = modelMatrix * vec4(p, 1.);
    float size = length(modelMatrix[1].xyz), bend = aShell * aShell * uFur * aLen * size;
    w.y -= bend * .34;
    w.xyz += (uWind + vec3(sin(uTime * 1.7 + aRest.z * 1.5), 0., cos(uTime * 1.3 + aRest.z)) * .10) * bend;
    vN = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FRAG = /* glsl */`
  uniform float uDense; varying vec3 vN, vR, vTint; varying float vS;
  float h3(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){
    vec3 q = mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6) * vR + 40.;
    float clump = n3(q * uDense * .32), hair = n3(q * uDense);
    if (vS > .01 && hair * .62 + clump * .52 < .16 + vS * .62) discard;
    vec3 n = normalize(vN);
    float sun = max(0., dot(n, normalize(vec3(-.42, .72, .62)))), up = n.y * .5 + .5;
    float root = mix(.70, 1., smoothstep(0., .75, vS)) * mix(.88, 1.05, clump);
    vec3 shade = mix(vec3(.62, .58, .74), vec3(.80, .85, .97), up);
    gl_FragColor = vec4(min((shade * .72 + vec3(1., .96, .90) * sun * .58) * root * vTint, 1.), 1.);
  }`;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, PI = Math.PI;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const solid = (geo, color, rough = .5) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })); m.frustumCulled = false; return m; };
const ball = (r, s = 20) => new THREE.SphereGeometry(r, s, Math.round(s * .7));
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

/* fur on any shape. The shape may move, the hairs stay where they grew (rest) */
export function pelt(base, uni, { fur = .3, shells = 16, dense = 13, len = () => 1, tint = () => [1, 1, 1], rest = null } = {}) {
  const g = new THREE.InstancedBufferGeometry(), p = base.attributes.position, L = [], T = []; g.index = base.index;
  g.setAttribute('position', p); g.setAttribute('normal', base.attributes.normal); g.setAttribute('aRest', rest || new THREE.Float32BufferAttribute(p.array.slice(), 3));
  for (let i = 0; i < p.count; i++) { L.push(len(i)); T.push(...tint(i)); }
  g.setAttribute('aLen', new THREE.Float32BufferAttribute(L, 1)); g.setAttribute('aTint', new THREE.Float32BufferAttribute(T, 3));
  g.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(shells).map((_, i) => i / (shells - 1)), 1)); g.instanceCount = shells;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: uni.uTime, uWind: uni.uWind, uFur: { value: fur }, uDense: { value: dense } } }));
  m.frustumCulled = false; return m;
}

/* ---- lines for the body, head first, tail tip last. The creature looks towards +z, the tail goes to its left (+x) */
const LINES = {
  sit:   [[0, 4.05, .30], [0, 3.15, .22], [0, 2.15, .12], [.05, 1.22, 0], [.75, .82, -.45], [1.85, .90, -.75], [2.62, 1.75, -.75], [2.45, 2.95, -.65], [2.10, 4.00, -.55], [2.60, 4.92, -.45], [3.62, 4.72, -.35], [4.00, 3.80, -.25]],
  run:   [[0, 2.55, 2.55], [0, 1.95, 2.25], [0, 1.35, 1.60], [0, 1.08, .75], [0, 1.02, -.15], [0, 1.00, -1.05], [0, 1.02, -1.95], [0, 1.12, -2.80], [0, 1.30, -3.60], [0, 1.60, -4.35], [0, 2.00, -5.00], [0, 2.50, -5.50]],
  sleep: [[-.45, 3.05, .62], [-.40, 2.20, .62], [.25, 1.30, .15], [1.60, .88, -.55], [1.75, .85, -1.55], [.55, .85, -2.15], [-.95, .85, -2.0], [-2.15, .85, -1.15], [-2.35, .82, .15], [-1.55, .80, 1.35], [-.15, .78, 1.95], [1.25, .76, 1.75]],
  tall:  [[0, 5.15, .20], [0, 4.10, .16], [0, 2.95, .10], [0, 1.75, 0], [.45, .92, -.35], [1.45, .76, -.65], [2.40, 1.05, -.70], [2.95, 1.95, -.60], [3.05, 3.00, -.55], [3.35, 3.95, -.45], [4.05, 4.45, -.35], [4.75, 4.05, -.25]],
  ring:  Array.from({ length: 12 }, (_, i) => { const a = PI / 2 - .25 + i / 11 * PI * 1.92; return [C(a) * 1.55, 2.35 + S(a) * 1.55, .35 - i * .06]; }),
};
const N = 12, RINGS = 64, SEG = 24;
const RADIUS = [.86, .92, .95, 1.06, 1.05, .94, .88, .86, .85, .83, .78, .66];

/* every move is a pose over time. line: how much of each shape. l/r arms lifted, lf/rf arms forward, sway, wave, bounce ... */
const REST = { sit: 1, run: 0, sleep: 0, tall: 0, ring: 0, y: 0, sq: 0, sway: 0, wave: 0, wag: .16, rz: 0, spin: 0, nod: 0, shake: 0, tilt: 0, l: .25, r: .25, lf: .35, rf: .35, shut: 0, eat: 0, step: 0 };
const hop = (t, f, h) => { const p = Math.abs(S(t * f)); return { y: p * h, sq: (1 - p) ** 3 * .14 - p * .05 }; };
const MOVES = {
  Idle: { pose: t => ({ sq: S(t * 2) * .014, tilt: S(t * .6) * .06, sway: S(t * .8) * .05 }) },
  Walking: { pose: () => ({ sit: 0, run: 1, wave: .20, step: 1, l: .2, r: .2, lf: .9, rf: .9 }) },
  Running: { pose: () => ({ sit: 0, run: 1, wave: .42, step: 1.7, l: .2, r: .2, lf: 1.2, rf: 1.2, y: .15 }) },
  Wave: { d: 2.4, pose: t => ({ r: 2.35 + S(t * 13) * .42, rf: .1, tilt: -.16, tall: .28, sit: .72, wag: .3 }) },
  Dance: { d: 5, pose: t => ({ ...hop(t, 6, .22), sway: S(t * 6) * .42, tilt: -S(t * 6) * .22, l: 1.4 + S(t * 6) * 1.0, r: 1.4 - S(t * 6) * 1.0, wag: .5, shut: S(t * 1.5) > .3 ? 1 : 0 }) },
  Jump: { d: 1.15, pose: t => { const u = t / 1.15, a = u < .2 || u > .82 ? 0 : S((u - .2) / .62 * PI); return { y: a * 1.9, sq: u < .2 ? smooth(0, .2, u) * .26 : u > .82 ? (1 - u) * 1.1 : -a * .06, tall: a * .8, sit: 1 - a * .8, l: .3 + a * 2, r: .3 + a * 2, wag: .4 }; } },
  Yes: { d: 1.4, pose: t => ({ nod: .1 + S(t * 11) * .26, tall: .2, sit: .8 }) },
  No: { d: 1.5, pose: t => ({ shake: S(t * 11) * .6, nod: .08 }) },
  Cheer: { d: 2, pose: t => ({ ...hop(t, 7.8, .5), tall: .45, sit: .55, l: 2.5 + S(t * 16) * .22, r: 2.5 - S(t * 16) * .22, lf: 0, rf: 0, shut: 1, wag: .6 }) },
  Roll: { d: 1.7, pose: t => { const u = smooth(.14, .88, t / 1.7), k = smooth(0, .16, t / 1.7) * smooth(1, .84, t / 1.7); return { ring: k, sit: 1 - k, spin: -u * PI * 2, shut: 1, y: S(u * PI) * .35, l: .1, r: .1, raw: 1 }; } },
  Point: { d: 2.6, pose: t => ({ l: 1.55 + S(t * 7) * .10, lf: .45, tall: .25, sit: .75, sway: .08, tilt: .1, wag: .3 }) },
  Eat: { d: 3.4, pose: t => ({ l: .55, r: .55, lf: 1.25, rf: 1.25, eat: t < .25 ? smooth(0, .25, t) : Math.max(0, 1 - Math.floor((t - .7) / .55) * .22 * (t > .7)), nod: .16 + S(t * 15) * .09, shut: S(t * 4) > .55 ? 1 : 0, wag: .6 }) },
  Sit: { hold: 1, pose: t => ({ sq: S(t * 1.8) * .014, tilt: S(t * .8) * .05 }) },
  Flop: { hold: 1, pose: t => { const k = smooth(.15, 1, t); return { sleep: k, sit: 1 - k, shut: t > .7 ? 1 : 0, wag: .04, sq: S(t * 1.5) * .02, l: .4, r: .4, lf: 1.1, rf: 1.1 }; } },
};

function claw() {   // a small dark hand with four thin fingers
  const g = new THREE.Group(), k = '#33222b'; g.add(solid(ball(.085, 12), k, .6));
  [-.75, -.22, .32, .85].forEach(a => { const f = solid(new THREE.CapsuleGeometry(.038, .19, 4, 8), k, .6); f.position.set(S(a) * .15, -C(a) * .15, .03); f.rotation.z = a; g.add(f); });
  return g;
}

export async function makeCreature({ side = 1 } = {}) {
  const uni = { uTime: { value: 0 }, uWind: { value: V() } };
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);

  /* the tube */
  const rows = RINGS + 1, cols = SEG + 1, count = rows * cols, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), rest = new Float32Array(count * 3), idx = [];
  const prof = Array.from({ length: rows }, (_, i) => { // rounded at both ends
    const t = i / RINGS, cap = t < .075 ? Math.sqrt(1 - ((.075 - t) / .075) ** 2) : t > .945 ? Math.sqrt(Math.max(0, 1 - ((t - .945) / .055) ** 2)) : 1, f = t * (N - 1), a = Math.min(N - 2, Math.floor(f)), k = f - a;
    return Math.max(.002, cap * (RADIUS[a] * (1 - k) + RADIUS[a + 1] * k));
  });
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = j / SEG * PI * 2, k = (i * cols + j) * 3; rest[k] = C(a) * prof[i]; rest[k + 1] = S(a) * prof[i]; rest[k + 2] = i / RINGS * 12;
    if (i < RINGS && j < SEG) { const q = i * cols + j; idx.push(q, q + cols, q + 1, q + 1, q + cols, q + cols + 1); }
  }
  const base = new THREE.BufferGeometry(); base.setIndex(idx); base.setAttribute('position', new THREE.BufferAttribute(pos, 3)); base.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  base.attributes.position.setUsage(THREE.DynamicDrawUsage); base.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  const front = i => { const a = (i % cols) / SEG * PI * 2; return C(a); }, ring = i => Math.floor(i / cols) / RINGS;   // j = 0 is the face side
  const coat = pelt(base, uni, { fur: .34, shells: 18, dense: 12, rest: new THREE.BufferAttribute(rest, 3),
    len: i => { const t = ring(i), f = front(i); return (t < .22 ? 1 - .88 * smooth(-.25, .35, f) * smooth(.22, .15, t) * smooth(.0, .035, t) : 1) * (t > .4 ? 1.12 : 1); },
    tint: i => { const t = ring(i), f = front(i), u = smooth(.30, .45, t) * smooth(.35, 1, -f) * .10; return [1 - u * .5, 1 - u, 1 - u * .7]; } });
  body.add(coat);

  /* the face rides on the head */
  const face = new THREE.Group(); body.add(face);
  const eyes = [-1, 1].map(s => {
    const e = at(new THREE.Group(), s * .415, 0, .87); e.rotation.y = s * .40; const disc = (r, c, z, rough) => { const m = solid(ball(r, 26), c, rough); m.scale.z = .30; m.position.z = z; e.add(m); return m; };
    disc(.36, '#4a3239', .0, .7); disc(.312, '#ffffff', .035, .4); const iris = disc(.235, '#2a1a20', .085, .18);
    const hi = at(solid(ball(.062, 12), '#ffffff', .2), -.055, .10, .165); hi.material.emissive.set('#ffffff'); e.add(hi); e.userData = { iris, hi }; face.add(e); return e;
  });
  const lids = [-1, 1].map(s => { const l = at(solid(new THREE.CapsuleGeometry(.032, .34, 4, 10), '#33222b'), s * .42, -.05, 1.0); l.rotation.set(0, s * .42, PI / 2 + s * .10); face.add(l); return l; });
  const nose = at(solid(ball(.075, 14), '#c9bcc4', .7), 0, -.27, 1.02); nose.scale.set(1.2, .8, .5); face.add(nose);

  /* arms and legs: a furry sleeve and a claw */
  const limb = (len, w) => { const g = new THREE.Group(), s = new THREE.SphereGeometry(1, 14, 12); s.scale(w, len * .55, w); s.translate(0, -len * .45, 0); s.computeVertexNormals(); g.add(pelt(s, uni, { fur: .13, shells: 9, dense: 13 })); const c = at(claw(), 0, -len * .98, .02); g.add(c); g.userData.claw = c; return g; };
  const arms = [-1, 1].map(() => { const a = limb(.92, .21); body.add(a); return a; }), feet = [-1, 1].map(() => { const f = limb(.66, .30); body.add(f); return f; });

  /* something to eat */
  const cookie = new THREE.Group(), bake = solid(new THREE.CylinderGeometry(.46, .46, .15, 34), '#b9793f', .9); bake.rotation.x = PI / 2; cookie.add(bake); for (let i = 0; i < 11; i++) { const a = i * 2.4, q = .10 + (i % 4) * .095; cookie.add(at(solid(ball(.06, 10), '#4f2c17', .7), C(a) * q, S(a) * q, .085)); } cookie.visible = false; body.add(cookie);

  /* an orchid to wear, for whoever finds all eight kinds */
  const bloom = new THREE.Group(); bloom.visible = false; face.add(bloom); bloom.position.set(.52, .62, .62); bloom.rotation.set(-.5, .5, -.3);
  for (let i = 0; i < 5; i++) { const a = PI / 2 + i / 5 * PI * 2, m = solid(ball(i % 5 === 0 || i === 2 || i === 3 ? .17 : .23, 14), '#f2b3d6', .7); m.position.set(C(a) * .24, S(a) * .24, 0); m.scale.set(1, 1, .35); bloom.add(m); } bloom.add(at(solid(ball(.12, 12), '#c81f6e', .6), 0, -.05, .07), at(solid(ball(.06, 10), '#ffd23a', .6), 0, .03, .15));

  const r = { group, height: 4.9, x: 0, target: null, speed: 1, look: { x: 0, y: 0 }, turn: 0, yaw: 0, side, onDone: null, names: Object.keys(MOVES), parts: { body, coat, face, eyes, lids, nose, arms, feet, cookie } };
  r.wear = on => { bloom.visible = on; };
  try { r.wear(JSON.parse(localStorage.getItem('am-orchids') || '[]').length >= 8); } catch {}
  addEventListener('orchid', e => r.wear(e.detail.found >= e.detail.of));
  let now = 'Idle', t = 0, clock = 0, blink = 2.4, px = 0, gait = 0; const c = { ...REST };
  const to = n => { now = n; t = 0; }; Object.defineProperty(r, 'now', { get: () => now });
  r.play = n => { if (!MOVES[n]) return false; r.target = null; to(n); return true; };
  r.walkTo = x => { r.target = x; const n = Math.abs(x - r.x) > r.speed * 2.2 ? 'Running' : 'Walking'; if (now !== n) to(n); };

  const P = Array.from({ length: N }, () => V()), curve = new THREE.CatmullRomCurve3(P, false, 'centripetal'), T = V(), F = V(), B = V(), Q = V(), up = V(), M4 = new THREE.Matrix4(), O = [], TA = [], FA = [], BA = [];
  for (let i = 0; i < rows; i++) { O.push(V()); TA.push(V()); FA.push(V()); BA.push(V()); }
  function shape() {
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), p = P[i].set(0, 0, 0); let w = 0; for (const n in LINES) { const k = Math.max(0, c[n]); if (k > .001) { const a = LINES[n][i]; p.x += a[0] * k; p.y += a[1] * k; p.z += a[2] * k; w += k; } } p.multiplyScalar(1 / (w || 1));
      const tail = smooth(.42, 1, u), rise = 1 - smooth(.0, .30, u), free = 1 - c.sleep * .9 - c.ring;
      if (free > 0) {
        p.x += c.sway * rise * 1.3 * free - c.sway * tail * 1.1 * free + S(clock * 2.1 - u * 5) * c.wag * tail * free; p.y += C(clock * 1.7 - u * 6) * c.wag * .45 * tail * free;
        p.x += r.look.x * .34 * rise * free * (1 - c.run); p.z += r.look.y * .30 * rise * free * (1 - c.run) + c.nod * rise * 1.1; p.y -= Math.abs(c.nod) * rise * .35;
      }
      const lope = c.run * c.wave; p.y += (S(gait - u * 8.5) * .8 + .55) * lope * (.45 + .55 * smooth(0, .25, u)); p.x += C(gait * .5 - u * 5) * lope * .25;
      p.y *= 1 - c.sq * (1 - tail * .4); p.x *= (1 + c.sq * .4) * r.side;
    }
    curve.updateArcLengths?.(); F.set(S(r.look.x * .75 * (1 - c.run) + c.shake), -.12 + c.sleep * .10, C(r.look.x * .75 * (1 - c.run) + c.shake)); if (c.run > .5) F.set(0, .25, 1); if (c.ring > .5) F.set(0, 0, 1);
    let len = 0; for (let i = 0; i < rows; i++) { curve.getPoint(i / RINGS, O[i]); if (i) len += O[i].distanceTo(O[i - 1]); }
    for (let i = 0; i < rows; i++) {
      T.copy(O[Math.min(rows - 1, i + 1)]).sub(O[Math.max(0, i - 1)]).normalize(); F.addScaledVector(T, -F.dot(T)).normalize(); B.crossVectors(F, T).normalize();   // B points to the creature's left (+x)
      TA[i].copy(T); FA[i].copy(F); BA[i].copy(B); const rr = prof[i], dr = (prof[Math.min(rows - 1, i + 1)] - prof[Math.max(0, i - 1)]) / (2 * len / RINGS);
      for (let j = 0; j < cols; j++) { const a = j / SEG * PI * 2, k = (i * cols + j) * 3; Q.copy(F).multiplyScalar(C(a)).addScaledVector(B, S(a)); pos[k] = O[i].x + Q.x * rr; pos[k + 1] = O[i].y + Q.y * rr; pos[k + 2] = O[i].z + Q.z * rr; Q.addScaledVector(T, -Math.max(-6, Math.min(6, dr))).normalize(); nor[k] = Q.x; nor[k + 1] = Q.y; nor[k + 2] = Q.z; }
    }
    base.attributes.position.needsUpdate = base.attributes.normal.needsUpdate = true;
  }
  const seat = (o, i, tilt = 0) => { up.copy(TA[i]).negate(); M4.makeBasis(BA[i], up, FA[i]); o.quaternion.setFromRotationMatrix(M4); if (tilt) o.rotateZ(tilt); o.position.copy(O[i]); };
  const joint = (o, i, x, z, lift, fwd, s) => { seat(o, i); o.position.addScaledVector(BA[i], x).addScaledVector(FA[i], z); o.rotateX(-fwd); o.rotateZ(s * lift); };

  r.update = dt => {
    t += dt; clock += dt; uni.uTime.value = clock;
    const m = MOVES[now]; if (m.d && t >= m.d) { const was = now; if (was === 'Roll') c.spin = 0; to('Idle'); r.onDone?.(was); }
    let want = r.turn;
    if (r.target != null) {
      const d = r.target - r.x, step = r.speed * (now === 'Running' ? 2.1 : 1) * dt; want = Math.sign(d) * 1.2;
      if (Math.abs(d) <= step) { r.x = r.target; r.target = null; to('Idle'); r.onDone?.('walk'); } else r.x += Math.sign(d) * step;
    }
    r.yaw += (want - r.yaw) * Math.min(1, dt * 7);
    const p = { ...REST, ...MOVES[now].pose(t) }, k = Math.min(1, dt * 12), quick = Math.min(1, dt * 20);
    for (const n in c) c[n] += (p[n] - c[n]) * (p.raw && n === 'spin' ? 1 : /^(sit|run|sleep|tall|ring)$/.test(n) ? k : quick);
    gait += dt * 11 * Math.max(.6, c.step);
    const v = dt ? (r.x - px) / dt / Math.max(1, r.speed) : 0; px = r.x; uni.uWind.value.x += (-v * .5 - uni.uWind.value.x) * Math.min(1, dt * 6);
    if ((blink -= dt) < -.13) blink = 1.6 + Math.random() * 3.4; const shut = c.shut > .5, open = blink < 0 && !shut ? .1 : 1;

    group.rotation.y = r.yaw; body.position.set(0, c.y, 0); body.rotation.set(0, 0, 0);
    if (c.ring > .01) { const a = c.spin, M = 2.35; body.rotation.z = a; body.position.set(S(a) * M, c.y + M * (1 - C(a)), 0); }
    shape();
    seat(face, 5, c.tilt); face.position.addScaledVector(TA[5], .06);
    const see = 1 - c.run; eyes.forEach((e, i) => { e.visible = !shut; e.scale.y = open; const { iris, hi } = e.userData; iris.position.x = r.look.x * .055 * see; iris.position.y = -r.look.y * .05 * see; hi.position.x = -.055 + r.look.x * .04 * see; }); lids.forEach(l => { l.visible = shut; });
    const run = S(gait) * c.run * Math.min(1, c.step), ar = Math.round(RINGS * .235), lg = Math.round(RINGS * .335);
    arms.forEach((a, i) => { const s = i ? 1 : -1, lift = i ? c.l : c.r, fwd = (i ? c.lf : c.rf) + run * (i ? .7 : -.7); joint(a, ar, s * .70, .45, lift, fwd, s); a.scale.setScalar(1 + smooth(.9, 2, lift) * .35); });
    feet.forEach((f, i) => { const s = i ? 1 : -1; if (c.run < .5 && c.sleep < .5 && c.ring < .5) { f.position.set(s * .58 + O[lg].x * .4, .66 - c.y * .25, .78 + O[lg].z * .3); f.rotation.set(-.35 - c.y * .3, 0, s * .16); } else joint(f, lg, s * .62, .55, .15, .2 - run * .8 * s, s); f.visible = c.sleep < .4 && c.ring < .4; }); arms.forEach(a => { a.visible = c.sleep < .4 && c.ring < .4; });
    cookie.visible = c.eat > .06; if (cookie.visible) { cookie.position.copy(O[14]).addScaledVector(FA[14], 1.42); cookie.scale.setScalar(.35 + c.eat * .75); cookie.rotation.set(-.1, 0, S(clock * 9) * .08); }
  };
  r.update(.001);
  return r;
}

export function lights(scene) {
  scene.add(new THREE.HemisphereLight('#e6f0ff', '#7d8450', 2));
  const sun = new THREE.DirectionalLight('#fff3dc', 2.4); sun.position.set(-3, 5, 6); scene.add(sun);
}
