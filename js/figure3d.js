// A 3D mannequin driven by the same joint angles as the 2D figure (figure.js), rendered with a small three.js build.
// Same API as figure(): { el, set(pose), morph(pose, ms), mirror(on), dispose() }. Drag to turn it, double-tap to reset.
// three.js is loaded on first use; if WebGL is missing the 2D figure is shown instead.
import { full, figure as figure2d, L as L2 } from './figure.js';

const K = 0.01;                                            // 2D units -> metres-ish
const L = Object.fromEntries(Object.entries(L2).map(([k, v]) => [k, v * K]));
const KEYS = ['t', 'h', 'c', 'ua1', 'fa1', 'ua2', 'fa2', 'th1', 'sh1', 'th2', 'sh2', 'f1', 'f2'];
const rad = a => a * Math.PI / 180;
const SH_Z = .165, HIP_Z = .085;
// how far behind the trunk each joint starts moving during a transition (fraction of the transition), so motion flows outward
const LAG = { t: 0, c: .03, h: .1, ua1: .06, ua2: .09, th1: .04, th2: .07, fa1: .14, fa2: .17, sh1: .11, sh2: .14, f1: .2, f2: .22 };

let threeP = null;
const loadThree = () => threeP || (threeP = import('./vendor/three.module.js'));

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Forward kinematics in the sagittal plane (x forward, y up), plus a lateral z for each side. */
function solve(q) {
  const st = (o, a, l) => [o[0] + Math.sin(rad(a)) * l, o[1] - Math.cos(rad(a)) * l];
  const pelvis = [0, 0], neck = st(pelvis, q.t, L.torso);
  const head = st(neck, q.h, L.neck * .42 + L.head * .92), neckTop = st(neck, q.h, L.neck * .42);
  const d = [(neck[0] - pelvis[0]) / L.torso, (neck[1] - pelvis[1]) / L.torso];
  // Positive c rounds the back: in 2D the control point moved toward the figure's back; mirror that here (y flipped).
  const ctrl = [(pelvis[0] + neck[0]) / 2 - d[1] * q.c * K, (pelvis[1] + neck[1]) / 2 + d[0] * q.c * K];
  const bez = s => { const u = 1 - s; return [u * u * pelvis[0] + 2 * u * s * ctrl[0] + s * s * neck[0], u * u * pelvis[1] + 2 * u * s * ctrl[1] + s * s * neck[1]]; };
  const sh = bez(.86);
  const j = { pelvis, neck, head, neckTop, sh, bez, hFront: rad(q.h - 90), hUp: rad(q.h) };
  for (const s of [1, 2]) {
    j['e' + s] = st(sh, q['ua' + s], L.ua); j['w' + s] = st(j['e' + s], q['fa' + s], L.fa);
    j['k' + s] = st(pelvis, q['th' + s], L.th); j['a' + s] = st(j['k' + s], q['sh' + s], L.sh);
    j['t' + s] = st(j['a' + s], q['f' + s], L.foot);
  }
  return j;
}

// Looks: an outfit (top, leggings, hair, mat, glow) and a skin tone. 'classic' follows the app theme colour.
export const SKINS = ['#f6dcc8', '#eec19f', '#d39a72', '#a8704c', '#7a4e33', '#4f3222'];
export const OUTFITS = {
  classic: { name: 'קלאסי', classic: true, glow: ['#bfe3d2', '#e9d8bf'] },
  sage: { name: 'מרווה', top: '#6fa58c', bottom: '#2f4f46', hair: '#3b2a22', mat: '#e8a593', glow: ['#bfe3d2', '#f6d7a8'] },
  sunset: { name: 'שקיעה', top: '#f4976c', bottom: '#7d3f6e', hair: '#4a2a20', mat: '#ffd59e', glow: ['#ffb38a', '#ffd27a', '#f78fb3'] },
  lavender: { name: 'לבנדר', top: '#b9a3e3', bottom: '#4b3f7a', hair: '#2e2233', mat: '#cfe6d8', glow: ['#d6c8ff', '#a8d8ff', '#f3c4fb'] },
  ocean: { name: 'אוקיינוס', top: '#4fc3e0', bottom: '#1f4e79', hair: '#1e1a17', mat: '#f6e7c8', glow: ['#9ee7ff', '#6fd3c7', '#c9f2ff'] },
  rose: { name: 'פרחים', top: '#f6a5bd', bottom: '#b84a72', hair: '#5a3325', mat: '#fde2e9', glow: ['#ffc2d4', '#ffe0f0', '#ffd3b0'] },
  sun: { name: 'שמש', top: '#ffcf5c', bottom: '#e9724c', hair: '#3a2618', mat: '#9bd1c0', glow: ['#ffe08a', '#ffb26b', '#fff1b8'] },
  forest: { name: 'יער', top: '#9bc53d', bottom: '#3d5a3a', hair: '#5b3a1e', mat: '#e7d3a7', glow: ['#d4f08a', '#9be0a5', '#fff4b0'] },
  night: { name: 'לילה', top: '#3c4f9a', bottom: '#151b3d', hair: '#0d0d12', mat: '#c7b8ff', glow: ['#8fa8ff', '#c7b8ff', '#ffffff'] },
  rainbow: { name: 'קשת', rainbow: true, hair: '#2b2024', mat: '#fff7ef', glow: ['#ff6b6b', '#feca57', '#48dbfb', '#1dd1a1', '#a29bfe', '#ff9ff3'] },
};
// chakra-like rainbow from the hips to the shoulders
const RAINBOW = ['#e84a5f', '#ff8c42', '#ffd23f', '#3bceac', '#3a86ff', '#6a4c93', '#c77dff'];
let look = { outfit: 'sage', skin: 1, particles: true };
const lookListeners = new Set();
/** Sets the look for every 3D figure on the page (live ones repaint). */
export function setLook(l) { look = { ...look, ...l }; lookListeners.forEach(f => f()); }
export const getLook = () => look;

// Torso cross-section along the spine: [s, half-depth, half-width]
const TORSO = [[0, .1, .155], [.12, .102, .162], [.25, .088, .13], [.38, .078, .112], [.5, .082, .122], [.62, .094, .145], [.74, .1, .158], [.84, .096, .165], [.93, .078, .128], [1, .05, .06]];

export function figure3d(pose = {}, { mirror = false, cls = '', interactive = true, still = false } = {}) {
  const el = document.createElement('div');
  el.className = 'fig3d ' + cls;
  const hint = document.createElement('span'); hint.className = 'fig3d-hint'; hint.textContent = 'גררי כדי לסובב';
  let cur = full(pose), from = cur, to = cur, t0 = 0, dur = 0, resolveMorph = null, mir = mirror, disposed = false, api3 = null, fallback = null;

  const api = {
    el,
    set(p) { cur = from = to = full(p); dur = 0; },
    morph(p, ms = 1100) {
      if (fallback) return fallback.morph(p, ms);
      from = { ...cur }; to = full(p); t0 = performance.now(); dur = ms;
      if (resolveMorph) resolveMorph();
      return new Promise(r => resolveMorph = r);
    },
    mirror(m) { mir = m; if (fallback) fallback.mirror(m); },
    dispose() { disposed = true; api3 && api3.dispose(); },
  };

  if (!webglOK()) { useFallback(); return api; }
  loadThree().then(T => { if (!disposed) api3 = build(T); }).catch(useFallback);
  function useFallback() {
    fallback = figure2d(cur, { mirror: mir, cls: 'fig-in3d' }); el.replaceChildren(fallback.el); el.classList.add('flat');
  }

  function build(T) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
    catch { useFallback(); return null; }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
    const canvas = renderer.domElement; el.append(canvas); if (interactive) el.append(hint);

    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 50);
    scene.add(new T.HemisphereLight(0xfff8ef, 0x8a7a6a, 1.5));
    const sun = new T.DirectionalLight(0xffffff, 2.4); sun.position.set(1.6, 3.4, 2.6); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 9 });
    sun.shadow.bias = -.0004; sun.shadow.radius = 5; scene.add(sun, sun.target);
    const rim = new T.DirectionalLight(0xdfe9ff, .9); rim.position.set(-2, 1.5, -2.5); scene.add(rim);

    const geos = [], mats = [];
    const G = g => (geos.push(g), g), M = m => (mats.push(m), m);
    // One material per role; far-side limbs get a slightly darker copy so the two sides read apart.
    const roleMats = {}, roles = [];
    const RM = role => roleMats[role] || (roleMats[role] = M(role.startsWith('skin') || role.startsWith('hair')
      ? new T.MeshPhysicalMaterial({ roughness: role.startsWith('hair') ? .45 : .52, sheen: .35, sheenRoughness: .6, sheenColor: new T.Color(role.startsWith('hair') ? 0x8a6a55 : 0xffd2c2) })
      : new T.MeshPhysicalMaterial({ roughness: .78, sheen: 1, sheenRoughness: .45, sheenColor: new T.Color(0xffffff).multiplyScalar(.35) })));
    const bodyMat = RM('skin'), farMat = RM('skin~');
    const hairMat = RM('hair'), matMat = M(new T.MeshStandardMaterial({ roughness: .95 }));
    const torsoMat = M(new T.MeshPhysicalMaterial({ roughness: .74, vertexColors: true, sheen: .9, sheenRoughness: .45, sheenColor: new T.Color(0x595959) }));
    const eyeMat = M(new T.MeshStandardMaterial({ color: 0x2a1d18, roughness: .4 })), blushMat = M(new T.MeshStandardMaterial({ color: 0xff8f8f, roughness: .9, transparent: true, opacity: .35 }));
    const roleColor = role => {
      const o = OUTFITS[look.outfit] || OUTFITS.sage, far = role.endsWith('~'), r = role.replace('~', '');
      let c;
      if (o.classic) { c = new T.Color(css('--fig') || '#3f6d5b').lerp(new T.Color('#ffffff'), .12); if (r === 'hair') c.multiplyScalar(.55); }
      else if (r === 'skin') c = new T.Color(SKINS[look.skin] || SKINS[1]);
      else if (r === 'hair') c = new T.Color(o.hair);
      else if (r.startsWith('rb')) c = new T.Color(RAINBOW[+r.slice(2)]);
      else c = new T.Color(o.rainbow ? (r === 'top' ? RAINBOW[5] : RAINBOW[1]) : o[r]);
      if (far) c.lerp(new T.Color(css('--bg') || '#f6f1ea'), .07).multiplyScalar(.86);
      return c;
    };
    const paint = () => {
      const o = OUTFITS[look.outfit] || OUTFITS.sage;
      for (const [m, role, far] of roles) m.material = RM(o.classic ? (far ? 'skin~' : 'skin') : role + (far ? '~' : ''));
      if (o.rainbow) RAINBOW.forEach((_, i) => { RM('rb' + i); RM('rb' + i + '~'); });
      matMat.color.set(o.classic ? (css('--acc') || '#e0937f') : o.mat);
      if (o.classic) matMat.color.lerp(new T.Color(css('--bg') || '#fff'), .25);
      paintTorso && paintTorso(); rainbowRoles && rainbowRoles();
      for (const k in roleMats) roleMats[k].color.copy(roleColor(k));
      eyeMat.visible = blushMat.visible = lipMat.visible = !o.classic; brows.forEach(b => b.visible = !o.classic);
      el.style.setProperty('--g1', o.glow[0]); el.style.setProperty('--g2', o.glow[1] || o.glow[0]);
      paintParticles && paintParticles();
    };
    let paintTorso = null, paintParticles = null, rainbowRoles = null;

    // floor: soft contact shadow + a yoga mat
    const ground = new T.Mesh(G(new T.PlaneGeometry(12, 12)), M(new T.ShadowMaterial({ opacity: .16 })));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const mShape = new T.Shape(), mw = .95, mh = .33, mr = .06;
    mShape.moveTo(-mw + mr, -mh); mShape.lineTo(mw - mr, -mh); mShape.quadraticCurveTo(mw, -mh, mw, -mh + mr); mShape.lineTo(mw, mh - mr); mShape.quadraticCurveTo(mw, mh, mw - mr, mh);
    mShape.lineTo(-mw + mr, mh); mShape.quadraticCurveTo(-mw, mh, -mw, mh - mr); mShape.lineTo(-mw, -mh + mr); mShape.quadraticCurveTo(-mw, -mh, -mw + mr, -mh);
    const mat = new T.Mesh(G(new T.ExtrudeGeometry(mShape, { depth: .008, bevelEnabled: true, bevelThickness: .003, bevelSize: .004, bevelSegments: 2, curveSegments: 6 })), matMat);
    mat.rotation.x = -Math.PI / 2; mat.position.y = .003; mat.receiveShadow = true; scene.add(mat);

    const blobC = document.createElement('canvas'); blobC.width = blobC.height = 128;
    { const g = blobC.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.5, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const blobTex = new T.CanvasTexture(blobC); mats.push(blobTex);
    const blob = new T.Mesh(G(new T.PlaneGeometry(1, 1)), M(new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .55 })));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .013; scene.add(blob);
    const outer = new T.Group(), body = new T.Group(); outer.add(body); scene.add(outer);
    const sphere = G(new T.SphereGeometry(1, 28, 20));
    const mesh = (geo, m = bodyMat) => { const x = new T.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; body.add(x); return x; };
    const ball = (r, m) => { const x = mesh(sphere, m); x.scale.setScalar(r); return x; };
    const ZAX = new T.Vector3(0, 0, 1), UP = new T.Vector3(0, 1, 0), tmpA = new T.Vector3(), tmpB = new T.Vector3(), tmpD = new T.Vector3();
    // limbs follow a muscle profile from the near joint (y=-.5) to the far one (y=+.5): r(f) * radius at that end
    const lathe = (r0, r1, bulge = 0, at = .35) => {
      const pts = [];
      for (let i = 0; i <= 14; i++) { const f = i / 14, r = r0 + (r1 - r0) * f, b = bulge * Math.exp(-Math.pow((f - at) / .28, 2)); pts.push(new T.Vector2(r * (1 + b), f - .5)); }
      return G(new T.LatheGeometry(pts, 20));
    };
    const limb = (len, r0, r1, m, bulge = 0, at = .35) => { const x = mesh(bulge ? lathe(r0, r1, bulge, at) : G(new T.CylinderGeometry(r1, r0, 1, 20, 1, true)), m); x.userData.len = len; return x; };
    const place = (x, a, b) => {
      tmpD.subVectors(b, a); const len = tmpD.length() || 1e-4;
      x.position.addVectors(a, b).multiplyScalar(.5); x.quaternion.setFromUnitVectors(UP, tmpD.divideScalar(len)); x.scale.set(1, len, 1);
    };

    // torso: one smooth tube with an elliptical cross-section, rebuilt along the spine curve every frame
    const RING = 22, SEG = 30, CAP0 = .1, CAP1 = .06;
    const tGeo = G(new T.BufferGeometry()), tPos = new Float32Array((SEG + 1) * RING * 3), idx = [];
    for (let i = 0; i < SEG; i++) for (let k = 0; k < RING; k++) {
      const a = i * RING + k, b = i * RING + (k + 1) % RING, c = a + RING, d = b + RING;
      idx.push(a, c, b, b, c, d);
    }
    tGeo.setAttribute('position', new T.BufferAttribute(tPos, 3)); tGeo.setIndex(idx);
    const tCol = new Float32Array((SEG + 1) * RING * 3); tGeo.setAttribute('color', new T.BufferAttribute(tCol, 3));
    const torso = mesh(tGeo, torsoMat);
    paintTorso = () => {
      const o = OUTFITS[look.outfit] || OUTFITS.sage, c = new T.Color();
      for (let i = 0; i <= SEG; i++) {
        const sv = Math.max(0, Math.min(1, i / SEG * (1 + CAP0 + CAP1) - CAP0));
        if (o.classic) c.copy(roleColor('skin'));
        else if (o.rainbow) { const f = Math.min(.999, sv / .92) * (RAINBOW.length - 1), k = Math.floor(f); c.set(RAINBOW[k]).lerp(new T.Color(RAINBOW[k + 1]), f - k); }
        else { const top = roleColor('top'), bot = roleColor('bottom'), f = Math.max(0, Math.min(1, (sv - .36) / .06)); c.copy(bot).lerp(top, f); if (sv > .97) c.copy(roleColor('skin')); }
        for (let r = 0; r < RING; r++) c.toArray(tCol, (i * RING + r) * 3);
      }
      tGeo.attributes.color.needsUpdate = true;
    };
    const prof = s => {
      s = Math.max(0, Math.min(1, s));
      for (let i = 1; i < TORSO.length; i++) if (s <= TORSO[i][0]) {
        const [s0, d0, w0] = TORSO[i - 1], [s1, d1, w1] = TORSO[i], f = (s - s0) / (s1 - s0), e = f * f * (3 - 2 * f);
        return [d0 + (d1 - d0) * e, w0 + (w1 - w0) * e];
      }
      return TORSO[TORSO.length - 1].slice(1);
    };
    const neckM = limb(L.neck, .062, .05), head = ball(L.head * .9), bun = ball(.05, hairMat);
    // hair: a cap over the back and top of the head, plus the bun
    const capGeo = G(new T.SphereGeometry(1, 28, 18, 0, Math.PI)), hairCap = mesh(capGeo, hairMat); hairCap.scale.setScalar(L.head * .96);
    head.scale.set(L.head * .88, L.head * .95, L.head * .84);
    const nose = ball(.012), ears = [ball(.016), ball(.016)];
    roles.push([nose, 'skin', false], [ears[0], 'skin', false], [ears[1], 'skin', false]);
    const eyes = [ball(.0075, eyeMat), ball(.0075, eyeMat)], blush = [ball(.012, blushMat), ball(.012, blushMat)];
    const arcGeo = (r, tube) => G(new T.TorusGeometry(r, tube, 6, 14, Math.PI));
    const browMat = hairMat, lipMat = M(new T.MeshStandardMaterial({ color: 0xb8505a, roughness: .5 }));
    const brows = [new T.Mesh(arcGeo(.011, .0022), browMat), new T.Mesh(arcGeo(.011, .0022), browMat)], smile = new T.Mesh(arcGeo(.012, .0024), lipMat);
    [...brows, smile].forEach(m => body.add(m));
    const TAIL = 7, tail = [...Array(TAIL)].map((_, i) => ball(.032 - i * .003, hairMat)), tailP = [], tailQ = [];
    tail.forEach(t => roles.push([t, 'hair', false]));
    const faceQ = new T.Quaternion(), flipZ = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI), basis = new T.Matrix4();
    [...eyes, ...blush].forEach(e => { e.castShadow = false; });
    let headR = 0;
    const girdle = limb(SH_Z * 2, .05, .05), hips = limb(HIP_Z * 2, .07, .07);
    const parts = {};
    for (const s of [1, 2]) {
      const m = s === 1 ? bodyMat : farMat;
      parts[s] = {
        ua: limb(L.ua, .045, .034, m, .14, .3), fa: limb(L.fa, .035, .025, m, .12, .25), th: limb(L.th, .074, .047, m, .1, .3), sh: limb(L.sh, .05, .033, m, .2, .28), ft: limb(L.foot, .034, .024, m),
        jS: ball(.05, m), jE: ball(.037, m), jW: ball(.03, m), hand: ball(.038, m), jH: ball(.075, m), jK: ball(.053, m), jA: ball(.039, m), toe: ball(.027, m),
      };
      parts[s].hand.scale.set(.028, .048, .02);
      parts[s].thumb = ball(.015, m); parts[s].thumb.scale.set(.012, .024, .012); parts[s].heel = ball(.03, m);
      const P = parts[s], far = s === 2, rb = OUTFITS[look.outfit]?.rainbow;
      roles.push([P.ua, 'top', far], [P.jS, 'top', far], [P.fa, 'skin', far], [P.jE, 'skin', far], [P.jW, 'skin', far], [P.hand, 'skin', far], [P.thumb, 'skin', far], [P.heel, 'skin', far],
        [P.th, 'bottom', far], [P.jH, 'bottom', far], [P.jK, 'bottom', far], [P.sh, 'bottom', far], [P.jA, 'skin', far], [P.ft, 'skin', far], [P.toe, 'skin', far]);
    }
    roles.push([neckM, 'skin', false], [head, 'skin', false], [girdle, 'top', false], [hips, 'bottom', false], [bun, 'hair', false], [hairCap, 'hair', false]);
    // the rainbow outfit colours each limb segment along the spectrum
    rainbowRoles = () => { if (!OUTFITS[look.outfit]?.rainbow) return;
      for (const [m, , far] of roles) { const P1 = parts[1], P2 = parts[2];
        const map = new Map([[P1.th, 1], [P2.th, 1], [P1.jH, 0], [P2.jH, 0], [hips, 0], [P1.jK, 2], [P2.jK, 2], [P1.sh, 2], [P2.sh, 2], [P1.ua, 5], [P2.ua, 5], [P1.jS, 5], [P2.jS, 5], [girdle, 5]]);
        if (map.has(m)) m.material = RM('rb' + map.get(m) + (far ? '~' : ''));
      } };

    const v = (p, z = 0) => new T.Vector3(p[0], p[1], z);
    let breathT = 0, blinkT = Math.random() * 4;
    const tailAnchor = new T.Vector3();
    // the ponytail: a short chain of hair beads with verlet physics, so it swings and settles after each move
    function stepTail(dt, note) {
      const seg = .024, g = -9.8 * dt * dt;
      if (!tailP.length) for (let i = 0; i < TAIL; i++) { tailP.push(tailAnchor.clone().add(new T.Vector3(0, -seg * i, 0))); tailQ.push(tailP[i].clone()); }
      for (let i = 1; i < TAIL; i++) { const p = tailP[i], q = tailQ[i]; tmpD.subVectors(p, q).multiplyScalar(.9); q.copy(p); p.add(tmpD); p.y += g; }
      for (let it = 0; it < 4; it++) {
        tailP[0].copy(tailAnchor);
        for (let i = 1; i < TAIL; i++) {
          const a = tailP[i - 1], b = tailP[i]; tmpD.subVectors(b, a); const d = tmpD.length() || 1e-5; b.copy(a).addScaledVector(tmpD, seg / d);
          tmpD.subVectors(b, head.position); const dh = tmpD.length(), min = headR + .028;           // stay outside the head
          if (dh < min) b.copy(head.position).addScaledVector(tmpD, min / (dh || 1));
        }
      }
      for (let i = 0; i < TAIL; i++) { tail[i].position.copy(tailP[i]); note(tailP[i], .03); }
    }
    function draw(q) {
      const br = still ? 0 : Math.sin(breathT) * .012;
      if (!still) { q = { ...q, ua1: q.ua1 - br * 40, ua2: q.ua2 - br * 40, h: q.h + Math.sin(breathT - .6) * .8, t: q.t + Math.sin(breathT * .5) * .5 * (Math.abs(q.th1 - 0) < 25 && Math.abs(q.th2 - 0) < 25 ? 1 : 0) }; }
      const j = solve(q);
      // torso: overlapping ellipsoids along the spine curve
      let minY = Infinity, minX = Infinity, maxX = -Infinity, maxY = -Infinity;
      const note = (p, r) => { minY = Math.min(minY, p.y - r); maxY = Math.max(maxY, p.y + r); minX = Math.min(minX, p.x - r); maxX = Math.max(maxX, p.x + r); };
      for (let i = 0; i <= SEG; i++) {
        // u runs over a rounded bottom cap, the spine, then a short top cap
        const u = i / SEG, span = 1 + CAP0 + CAP1, x = u * span - CAP0;
        const s = Math.max(0, Math.min(1, x)), a = j.bez(Math.max(0, s - .02)), b = j.bez(Math.min(1, s + .02)), p = j.bez(s);
        let tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        let [dpt, w] = prof(s), cx = p[0], cy = p[1], k = 1;
        if (x < 0) { const f = -x / CAP0; cx -= tx * -x * .8; cy -= ty * -x * .8; k = Math.sqrt(Math.max(0, 1 - f * f)); }
        if (x > 1) { const f = (x - 1) / CAP1; cx += tx * (x - 1) * .6; cy += ty * (x - 1) * .6; k = Math.sqrt(Math.max(0, 1 - f * f)); }
        const chest = s > .5 && s < .95 ? 1 + br * 2.4 * Math.sin((s - .5) / .45 * Math.PI) : 1;
        dpt *= k * chest; w *= k * (1 + br * .6);
        const nx = ty, ny = -tx, fwd = s > .58 && s < .88 ? .026 * Math.pow(Math.sin((s - .58) / .3 * Math.PI), 1.5) : 0;
        for (let r = 0; r < RING; r++) {
          const th = r / RING * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th), o = (i * RING + r) * 3;
          const dd = dpt + (c > 0 ? fwd * c : 0);
          tPos[o] = cx + nx * dd * c; tPos[o + 1] = cy + ny * dd * c; tPos[o + 2] = w * sn;
        }
        note({ x: cx, y: cy }, dpt);
      }
      tGeo.attributes.position.needsUpdate = true; tGeo.computeVertexNormals(); tGeo.computeBoundingSphere();
      const shP = j.sh, neckA = v(j.bez(.95)), neckB = v(j.neckTop);
      place(neckM, neckA, neckB);
      head.position.copy(v(j.head)); note(head.position, L.head);
      // a hair bun at the back of the head
      const fx = Math.sin(j.hFront), fy = -Math.cos(j.hFront), ux = Math.sin(j.hUp), uy = -Math.cos(j.hUp);
      bun.position.set(j.head[0] - fx * .085 + ux * .045, j.head[1] - fy * .085 + uy * .045, 0); note(bun.position, .05); bun.scale.setScalar(.04);
      hairCap.position.copy(head.position).addScaledVector(tmpA.set(-fx, -fy, 0), .006);
      hairCap.quaternion.setFromUnitVectors(ZAX, tmpB.set(-fx + ux * .75, -fy + uy * .75, 0).normalize());
      const R = L.head * .9;
      head.quaternion.setFromUnitVectors(UP, tmpA.set(ux, uy, 0).normalize());
      nose.position.copy(head.position).addScaledVector(tmpA.set(fx, fy, 0), R * .97).addScaledVector(tmpB.set(ux, uy, 0), -R * .05); nose.scale.set(.011, .016, .01);
      for (const [i, zz] of [[0, 1], [1, -1]]) { ears[i].position.copy(head.position).addScaledVector(tmpA.set(-fx * .12, -fy * .12, zz * .93), R); ears[i].scale.set(.012, .02, .008); }
      const blink = (blinkT % 4.2) < .12 ? .15 : 1;
      for (const [i, zz] of [[0, 1], [1, -1]]) {
        tmpB.set(fx * .9 + ux * .12, fy * .9 + uy * .12, zz * .4).normalize();
        eyes[i].position.copy(head.position).addScaledVector(tmpB, R * .99); eyes[i].scale.set(.0075, .0045 * blink, .0075);
        tmpB.set(fx * .88 - ux * .18, fy * .88 - uy * .18, zz * .55).normalize();
        blush[i].position.copy(head.position).addScaledVector(tmpB, R * .93); blush[i].scale.set(.012, .008, .012);
      }
      // a face frame: x across the face, y up the head, z out of the face; arcs lie flat on it
      basis.makeBasis(tmpA.set(0, 0, -1), tmpB.set(ux, uy, 0), tmpD.set(fx, fy, 0)); faceQ.setFromRotationMatrix(basis);
      for (const [i, zz] of [[0, 1], [1, -1]]) {
        tmpB.set(fx * .8 + ux * .36, fy * .8 + uy * .36, zz * .4).normalize();
        brows[i].position.copy(head.position).addScaledVector(tmpB, R * .99); brows[i].quaternion.copy(faceQ);
      }
      tmpB.set(fx * .9 - ux * .34, fy * .9 - uy * .34, 0).normalize();
      smile.position.copy(head.position).addScaledVector(tmpB, R * .93); smile.quaternion.copy(faceQ).multiply(flipZ);
      headR = R; tailAnchor.copy(bun.position).addScaledVector(tmpA.set(-fx, -fy, 0), .02);
      place(girdle, v(shP, -SH_Z * .8), v(shP, SH_Z * .8));
      place(hips, v(j.pelvis, -HIP_Z), v(j.pelvis, HIP_Z));
      for (const s of [1, 2]) {
        const z = s === 1 ? 1 : -1, P = parts[s];
        const S = v(shP, z * SH_Z), E = v(j['e' + s], z * SH_Z * 1.02), W = v(j['w' + s], z * SH_Z * 1.02);
        const H = v(j.pelvis, z * HIP_Z), Kn = v(j['k' + s], z * HIP_Z), A = v(j['a' + s], z * HIP_Z), Tt = v(j['t' + s], z * HIP_Z);
        place(P.ua, S, E); place(P.fa, E, W); place(P.th, H, Kn); place(P.sh, Kn, A); place(P.ft, A, Tt);
        P.jS.position.copy(S); P.jE.position.copy(E); P.jW.position.copy(W); P.jH.position.copy(H); P.jK.position.copy(Kn); P.jA.position.copy(A); P.toe.position.copy(Tt);
        tmpA.subVectors(W, E).normalize(); P.hand.position.copy(W).addScaledVector(tmpA, .042); P.hand.quaternion.setFromUnitVectors(UP, tmpA);
        // thumb on the inner side of the palm; heel just behind the ankle, away from the toes
        P.thumb.position.copy(W).addScaledVector(tmpA, .03); P.thumb.position.z -= z * .022; P.thumb.quaternion.copy(P.hand.quaternion);
        tmpB.subVectors(A, Tt).normalize(); P.heel.position.copy(A).addScaledVector(tmpB, .022); P.heel.position.y -= .012; P.heel.scale.set(.032, .028, .03);
        note(E, .04); note(W, .04); note(P.hand.position, .045); note(Kn, .055); note(A, .04); note(Tt, .03); note(H, .075);
      }
      stepTail(lastDt, note);
      body.position.set(-(minX + maxX) / 2, -minY, 0);
      // the contact shadow spreads with what touches the floor: wide when lying down, small when standing
      const lowW = Math.max(.25, (maxX - minX)), flat = Math.max(0, 1 - (maxY - minY) / 1.6);
      blob.scale.set(lowW * (.75 + flat * .4), .55 + flat * .2, 1); blob.material.opacity = .32 + flat * .25;
      return { w: maxX - minX, h: maxY - minY };
    }

    // camera orbit
    const BASE_YAW = .62, BASE_PITCH = .14;
    let yaw = BASE_YAW, pitch = BASE_PITCH, dragging = false, lastX = 0, lastY = 0, lastTouch = 0, idleAt = 0, zoom = 1;
    let fitW = 1, fitH = 1.7, lastTap = 0;
    if (interactive) {
      canvas.style.touchAction = 'pan-y';
      canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); el.classList.add('touched');
        const n = performance.now(); if (n - lastTap < 320) { yaw = BASE_YAW; pitch = BASE_PITCH; zoom = 1; } lastTap = n; });
      canvas.addEventListener('pointermove', e => {
        if (!dragging) return;
        yaw -= (e.clientX - lastX) * .011; pitch = Math.max(-.05, Math.min(1.25, pitch + (e.clientY - lastY) * .006));
        lastX = e.clientX; lastY = e.clientY; lastTouch = performance.now();
      });
      const up = () => { dragging = false; lastTouch = performance.now(); };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.6, Math.min(1.6, zoom * (e.deltaY > 0 ? 1.08 : .93))); }, { passive: false });
    }

    let w = 0, h = 0;
    const resize = () => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (r.width === w && r.height === h) return; w = r.width; h = r.height;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el);
    const themeObs = new MutationObserver(paint); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', paint); lookListeners.add(paint);
    let visible = true;
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(el);

    // floating motes of light that drift upward and swell with the breath
    const NP = 70, pGeo = G(new T.BufferGeometry()), pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pSpd = new Float32Array(NP);
    for (let i = 0; i < NP; i++) { pPos[i * 3] = (Math.random() - .5) * 2.4; pPos[i * 3 + 1] = Math.random() * 2; pPos[i * 3 + 2] = (Math.random() - .5) * 1.6; pSpd[i] = .04 + Math.random() * .08; }
    pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new T.BufferAttribute(pCol, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 64;
    { const g = dot.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    const dotTex = new T.CanvasTexture(dot); mats.push(dotTex);
    const pMat = M(new T.PointsMaterial({ size: .07, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, opacity: .85 }));
    const motes = new T.Points(pGeo, pMat); scene.add(motes);
    paintParticles = () => {
      const o = OUTFITS[look.outfit] || OUTFITS.sage, dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
      pMat.blending = dark ? T.AdditiveBlending : T.NormalBlending; pMat.needsUpdate = true;
      const c = new T.Color(); for (let i = 0; i < NP; i++) { c.set(o.glow[i % o.glow.length]); if (!dark) c.multiplyScalar(.92); c.toArray(pCol, i * 3); }
      pGeo.attributes.color.needsUpdate = true; motes.visible = look.particles !== false && !still;
    };

    const target = new T.Vector3(0, .8, 0), curTarget = new T.Vector3(0, .8, 0);
    let curDist = 4, raf = 0, attached = false, lastNow = performance.now();
    // ease in-out with a whisper of overshoot, so the body settles into a pose instead of stopping dead
    const ease = x => { const c1 = .7, c2 = c1 * 1.525; return x < .5 ? (Math.pow(2 * x, 2) * ((c2 + 1) * 2 * x - c2)) / 2 : (Math.pow(2 * x - 2, 2) * ((c2 + 1) * (x * 2 - 2) + c2) + 2) / 2; };
    let swing = 0, lastDt = 1 / 60;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!el.isConnected) { if (attached) dispose(); return; }
      attached = true;
      const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now; lastDt = dt;
      if (!visible || document.hidden) return;
      resize();
      if (dur) {
        const x = Math.min(1, (now - t0) / dur), q = {};
        for (const k of KEYS) { const d = LAG[k] || 0, xk = Math.max(0, Math.min(1, (x - d) / (1 - .22))); q[k] = from[k] + (to[k] - from[k]) * ease(xk); }
        cur = q; swing = Math.sin(x * Math.PI) * .28; if (x >= 1) { cur = to; dur = 0; swing = 0; resolveMorph && resolveMorph(); resolveMorph = null; }
      }
      if (motes.visible) {
        const pa = pGeo.attributes.position.array, lift = 1 + Math.max(0, Math.sin(breathT)) * .6;
        for (let i = 0; i < NP; i++) { pa[i * 3 + 1] += pSpd[i] * dt * lift; pa[i * 3] += Math.sin(now / 1500 + i) * dt * .02; if (pa[i * 3 + 1] > 2.1) { pa[i * 3 + 1] = 0; pa[i * 3] = (Math.random() - .5) * 2.4; } }
        pGeo.attributes.position.needsUpdate = true; pMat.size = .06 + Math.sin(breathT) * .012;
      }
      breathT += dt * (Math.PI * 2 / 6); blinkT += dt;
      outer.scale.x = mir ? -1 : 1;
      const size = draw(cur);
      fitW += (size.w - fitW) * Math.min(1, dt * 3); fitH += (size.h - fitH) * Math.min(1, dt * 3);
      // gentle idle sway when nobody is touching it
      if (!dragging && !still && now - lastTouch > 2500) {
        idleAt += dt;
        const goalYaw = BASE_YAW + Math.sin(idleAt * .3) * .32;
        yaw += (goalYaw - yaw) * Math.min(1, dt * .8); pitch += (BASE_PITCH - pitch) * Math.min(1, dt * .8);
      }
      const yawNow = (yaw + swing) * (mir ? -1 : 1);
      const vfov = rad(cam.fov), hfov = 2 * Math.atan(Math.tan(vfov / 2) * cam.aspect);
      const need = Math.max((fitH + .35) / 2 / Math.tan(vfov / 2), (Math.max(fitW, .9) + .35) / 2 / Math.tan(hfov / 2)) * zoom;
      curDist += (need - curDist) * Math.min(1, dt * 3);
      target.set(0, fitH * .48, 0); curTarget.lerp(target, Math.min(1, dt * 3));
      cam.position.set(curTarget.x + Math.sin(yawNow) * Math.cos(pitch) * curDist, curTarget.y + Math.sin(pitch) * curDist, curTarget.z + Math.cos(yawNow) * Math.cos(pitch) * curDist);
      cam.lookAt(curTarget);
      renderer.render(scene, cam);
    }
    paint();
    raf = requestAnimationFrame(frame);

    function dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); themeObs.disconnect(); mq.removeEventListener?.('change', paint); lookListeners.delete(paint);
      geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose());
      renderer.dispose(); renderer.forceContextLoss?.(); canvas.remove();
      if (resolveMorph) { resolveMorph(); resolveMorph = null; }
    }
    return { dispose };
  }
  return api;
}
