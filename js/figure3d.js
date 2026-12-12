// A 3D mannequin driven by the same joint angles as the 2D figure (figure.js), rendered with a small three.js build.
// Same API as figure(): { el, set(pose), morph(pose, ms), mirror(on), dispose() }. Drag to turn it, double-tap to reset.
// three.js is loaded on first use; if WebGL is missing the 2D figure is shown instead.
import { full, figure as figure2d, L as L2 } from './figure.js';

const K = 0.01;                                            // 2D units -> metres-ish
const L = Object.fromEntries(Object.entries(L2).map(([k, v]) => [k, v * K]));
const KEYS = ['t', 'h', 'c', 'ua1', 'fa1', 'ua2', 'fa2', 'th1', 'sh1', 'th2', 'sh2', 'f1', 'f2'];
const rad = a => a * Math.PI / 180;
const SH_Z = .165, HIP_Z = .085;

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
  const head = st(neck, q.h, L.neck + L.head), neckTop = st(neck, q.h, L.neck * .9);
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

// Torso cross-section along the spine: [s, half-depth, half-width]
const TORSO = [[0, .1, .15], [.12, .1, .155], [.25, .09, .135], [.38, .083, .122], [.5, .086, .13], [.62, .096, .15], [.74, .104, .165], [.84, .1, .17], [.93, .08, .13], [1, .05, .06]];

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
    const bodyMat = M(new T.MeshStandardMaterial({ roughness: .58, metalness: .02 }));
    const farMat = M(new T.MeshStandardMaterial({ roughness: .6, metalness: .02 }));
    const hairMat = M(new T.MeshStandardMaterial({ roughness: .8 }));
    const matMat = M(new T.MeshStandardMaterial({ roughness: .95 }));
    const paint = () => {
      const fig = new T.Color(css('--fig') || '#3f6d5b'), far = fig.clone().lerp(new T.Color(css('--bg') || '#f6f1ea'), .18);
      bodyMat.color.copy(fig).lerp(new T.Color('#ffffff'), .12); farMat.color.copy(far);
      hairMat.color.copy(fig).multiplyScalar(.55);
      matMat.color.set(css('--acc') || '#e0937f').lerp(new T.Color(css('--bg') || '#fff'), .25);
    };
    paint();

    // floor: soft contact shadow + a yoga mat
    const ground = new T.Mesh(G(new T.PlaneGeometry(12, 12)), M(new T.ShadowMaterial({ opacity: .16 })));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const mat = new T.Mesh(G(new T.BoxGeometry(1.9, .012, .66)), matMat); mat.position.y = .006; mat.receiveShadow = true; scene.add(mat);

    const outer = new T.Group(), body = new T.Group(); outer.add(body); scene.add(outer);
    const sphere = G(new T.SphereGeometry(1, 28, 20));
    const mesh = (geo, m = bodyMat) => { const x = new T.Mesh(geo, m); x.castShadow = true; x.receiveShadow = true; body.add(x); return x; };
    const ball = (r, m) => { const x = mesh(sphere, m); x.scale.setScalar(r); return x; };
    const UP = new T.Vector3(0, 1, 0), tmpA = new T.Vector3(), tmpB = new T.Vector3(), tmpD = new T.Vector3();
    const limb = (len, r0, r1, m) => { const g = G(new T.CylinderGeometry(r1, r0, 1, 20, 1, true)); const x = mesh(g, m); x.userData.len = len; return x; };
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
    const torso = mesh(tGeo);
    const prof = s => {
      s = Math.max(0, Math.min(1, s));
      for (let i = 1; i < TORSO.length; i++) if (s <= TORSO[i][0]) {
        const [s0, d0, w0] = TORSO[i - 1], [s1, d1, w1] = TORSO[i], f = (s - s0) / (s1 - s0), e = f * f * (3 - 2 * f);
        return [d0 + (d1 - d0) * e, w0 + (w1 - w0) * e];
      }
      return TORSO[TORSO.length - 1].slice(1);
    };
    const neckM = limb(L.neck, .05, .043), head = ball(L.head * .9), bun = ball(.05, hairMat);
    const girdle = limb(SH_Z * 2, .05, .05), hips = limb(HIP_Z * 2, .07, .07);
    const parts = {};
    for (const s of [1, 2]) {
      const m = s === 1 ? bodyMat : farMat;
      parts[s] = {
        ua: limb(L.ua, .047, .037, m), fa: limb(L.fa, .036, .027, m), th: limb(L.th, .074, .052, m), sh: limb(L.sh, .052, .037, m), ft: limb(L.foot, .036, .026, m),
        jS: ball(.05, m), jE: ball(.037, m), jW: ball(.03, m), hand: ball(.038, m), jH: ball(.075, m), jK: ball(.053, m), jA: ball(.039, m), toe: ball(.027, m),
      };
      parts[s].hand.scale.set(.03, .045, .022);
    }

    const v = (p, z = 0) => new T.Vector3(p[0], p[1], z);
    let breathT = 0;
    function draw(q) {
      const j = solve(q), br = still ? 0 : Math.sin(breathT) * .012;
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
        const nx = ty, ny = -tx, fwd = s > .55 && s < .92 ? .012 * Math.sin((s - .55) / .37 * Math.PI) : 0;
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
      bun.position.set(j.head[0] - fx * .095 + ux * .03, j.head[1] - fy * .095 + uy * .03, 0); note(bun.position, .05);
      place(girdle, v(shP, -SH_Z * .8), v(shP, SH_Z * .8));
      place(hips, v(j.pelvis, -HIP_Z), v(j.pelvis, HIP_Z));
      for (const s of [1, 2]) {
        const z = s === 1 ? 1 : -1, P = parts[s];
        const S = v(shP, z * SH_Z), E = v(j['e' + s], z * SH_Z * 1.02), W = v(j['w' + s], z * SH_Z * 1.02);
        const H = v(j.pelvis, z * HIP_Z), Kn = v(j['k' + s], z * HIP_Z), A = v(j['a' + s], z * HIP_Z), Tt = v(j['t' + s], z * HIP_Z);
        place(P.ua, S, E); place(P.fa, E, W); place(P.th, H, Kn); place(P.sh, Kn, A); place(P.ft, A, Tt);
        P.jS.position.copy(S); P.jE.position.copy(E); P.jW.position.copy(W); P.jH.position.copy(H); P.jK.position.copy(Kn); P.jA.position.copy(A); P.toe.position.copy(Tt);
        tmpA.subVectors(W, E).normalize(); P.hand.position.copy(W).addScaledVector(tmpA, .04); P.hand.quaternion.setFromUnitVectors(UP, tmpA);
        note(E, .04); note(W, .04); note(P.hand.position, .045); note(Kn, .055); note(A, .04); note(Tt, .03); note(H, .075);
      }
      body.position.set(-(minX + maxX) / 2, -minY, 0);
      return { w: maxX - minX, h: maxY - minY };
    }

    // camera orbit
    const BASE_YAW = .32, BASE_PITCH = .16;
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
    const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', paint);
    let visible = true;
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(el);

    const target = new T.Vector3(0, .8, 0), curTarget = new T.Vector3(0, .8, 0);
    let curDist = 4, raf = 0, attached = false, lastNow = performance.now();
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!el.isConnected) { if (attached) dispose(); return; }
      attached = true;
      const dt = Math.min(.1, (now - lastNow) / 1000); lastNow = now;
      if (!visible || document.hidden) return;
      resize();
      if (dur) {
        const x = Math.min(1, (now - t0) / dur), e = ease(x), q = {};
        for (const k of KEYS) q[k] = from[k] + (to[k] - from[k]) * e;
        cur = q; if (x >= 1) { cur = to; dur = 0; resolveMorph && resolveMorph(); resolveMorph = null; }
      }
      breathT += dt * (Math.PI * 2 / 6);
      outer.scale.x = mir ? -1 : 1;
      const size = draw(cur);
      fitW += (size.w - fitW) * Math.min(1, dt * 3); fitH += (size.h - fitH) * Math.min(1, dt * 3);
      // gentle idle sway when nobody is touching it
      if (!dragging && !still && now - lastTouch > 2500) {
        idleAt += dt;
        const goalYaw = BASE_YAW + Math.sin(idleAt * .35) * .45;
        yaw += (goalYaw - yaw) * Math.min(1, dt * .8); pitch += (BASE_PITCH - pitch) * Math.min(1, dt * .8);
      }
      const vfov = rad(cam.fov), hfov = 2 * Math.atan(Math.tan(vfov / 2) * cam.aspect);
      const need = Math.max((fitH + .35) / 2 / Math.tan(vfov / 2), (Math.max(fitW, .9) + .35) / 2 / Math.tan(hfov / 2)) * zoom;
      curDist += (need - curDist) * Math.min(1, dt * 3);
      target.set(0, fitH * .48, 0); curTarget.lerp(target, Math.min(1, dt * 3));
      cam.position.set(curTarget.x + Math.sin(yaw) * Math.cos(pitch) * curDist, curTarget.y + Math.sin(pitch) * curDist, curTarget.z + Math.cos(yaw) * Math.cos(pitch) * curDist);
      cam.lookAt(curTarget);
      renderer.render(scene, cam);
    }
    raf = requestAnimationFrame(frame);

    function dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); themeObs.disconnect(); mq.removeEventListener?.('change', paint);
      geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose());
      renderer.dispose(); renderer.forceContextLoss?.(); canvas.remove();
      if (resolveMorph) { resolveMorph(); resolveMorph = null; }
    }
    return { dispose };
  }
  return api;
}
