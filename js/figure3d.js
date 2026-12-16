// The woman who shows the poses: a real human mesh posed by body3d.js, rendered with a small three.js build.
// Same API as figure(): { el, set(pose), morph(pose, ms), mirror(on), dispose() }. Drag to turn her, double-tap to reset.
// three.js and the model load on first use; if WebGL is missing or a file fails to load, the 2D drawing is shown instead.
import { figure as figure2d } from './figure.js';
import { full3, loadModel, makeRig, KEYS3 } from './body3d.js';

const rad = a => a * Math.PI / 180;
// how far behind the trunk each joint starts moving during a transition (fraction of the transition), so motion flows outward
const LAG = { c: .03, h: .1, hy: .1, ua1: .06, ub1: .06, ua2: .09, ub2: .09, th1: .04, tb1: .04, th2: .07, tb2: .07, fa1: .14, fb1: .14, fa2: .17, fb2: .17, sh1: .11, sb1: .11, sh2: .14, sb2: .14, f1: .2, f2: .22 };

let threeP = null;
const loadThree = () => threeP || (threeP = import('./vendor/three.module.js').catch(e => { threeP = null; throw e; }));
const texUrl = n => new URL('../model/' + n, import.meta.url).href;

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch { return false; }
}

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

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
let look = { outfit: 'sage', skin: 1 };
const lookListeners = new Set();
/** Sets the look for every 3D figure on the page (live ones repaint). */
export function setLook(l) { look = { ...look, ...l }; lookListeners.forEach(f => f()); }
export const getLook = () => look;

export function figure3d(pose = {}, { mirror = false, cls = '', interactive = true, still = false, floor = true } = {}) {
  const el = document.createElement('div');
  el.className = 'fig3d ' + cls;
  const hint = document.createElement('span'); hint.className = 'fig3d-hint'; hint.textContent = 'גררי כדי לסובב';
  let src = pose, cur = full3(pose), from = cur, to = cur, t0 = 0, dur = 0, resolveMorph = null, mir = mirror, disposed = false, api3 = null, fallback = null;

  const api = {
    el,
    set(p) { src = p; cur = from = to = full3(p); dur = 0; },
    morph(p, ms = 1100) {
      src = p; if (fallback) return fallback.morph(p, ms);
      from = { ...cur }; to = full3(p); t0 = performance.now(); dur = ms;
      if (resolveMorph) resolveMorph();
      return new Promise(r => resolveMorph = r);
    },
    mirror(m) { mir = m; if (fallback) fallback.mirror(m); },
    get inner() { return api3; },
    dispose() { disposed = true; api3 && api3.dispose(); },
  };

  if (!webglOK()) { useFallback(); return api; }
  el.classList.add('loading');
  Promise.all([loadThree(), loadModel()]).then(([T, model]) => { if (!disposed) api3 = build(T, model); }).catch(e => { console.warn('3D figure unavailable', e); useFallback(); });
  function useFallback() {
    if (fallback || disposed) return;
    fallback = figure2d(src, { mirror: mir, cls: 'fig-in3d' }); el.replaceChildren(fallback.el); el.classList.remove('loading'); el.classList.add('flat');
  }

  function build(T, model) {
    let renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
    catch { useFallback(); return null; }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
    const canvas = renderer.domElement; el.append(canvas); if (interactive) el.append(hint);
    const bin = [], keep = x => (bin.push(x), x);

    // a studio: one large soft window from her front-left, a weaker fill, light bouncing off the floor
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 50);
    {
      const room = new T.Scene(), box = new T.BoxGeometry(), lamp = (x, y, z, w, h, d, c, i) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m); };
      const walls = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(0xcfc8be).multiplyScalar(.55), side: T.BackSide })); walls.scale.set(12, 8, 12); walls.position.y = 3; room.add(walls);
      lamp(3, 4, 5, 4, 4, .2, 0xfff3e2, 7); lamp(-5, 3, 2, .2, 4, 5, 0xe6eefb, 2.4); lamp(0, 6.5, 0, 5, .2, 5, 0xffffff, 2); lamp(0, -.8, 0, 8, .1, 8, 0xb98f70, .8);
      const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(room, .04); scene.environment = rt.texture; scene.environmentIntensity = .62; keep(rt); pm.dispose(); box.dispose(); room.traverse(o => o.material?.dispose());
    }
    const sun = new T.DirectionalLight(0xfff1df, 2.1); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: .5, far: 9 });
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 4; scene.add(sun, sun.target);
    const rim = new T.DirectionalLight(0xe4edff, .8); scene.add(rim);

    let loading = 0; const loader = new T.TextureLoader();
    const tex = (name, srgb = true) => { loading++; const done = () => { if (!--loading) el.classList.remove('loading'); }, t = keep(loader.load(texUrl(name), done, undefined, done)); t.flipY = true; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    const M = m => keep(m);
    const mats = {
      body: M(new T.MeshPhysicalMaterial({ map: tex('skin.webp'), roughness: .56, sheen: .25, sheenRoughness: .5, sheenColor: new T.Color(0xff9a7a) })),
      cloth: M(new T.MeshPhysicalMaterial({ map: tex('cloth-ao.webp'), normalMap: tex('cloth-normal.webp', false), vertexColors: true, roughness: .82, sheen: .5, sheenRoughness: .5, sheenColor: new T.Color(0x666666) })),
      hair: M(new T.MeshStandardMaterial({ map: tex('hair.webp'), roughness: .55, alphaTest: .6, side: T.DoubleSide })),
      eyes: M(new T.MeshStandardMaterial({ map: tex('eye.webp'), roughness: .08, color: new T.Color(1.5, 1.45, 1.4) })),
      brows: M(new T.MeshStandardMaterial({ map: tex('brows.webp'), roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })),
      lashes: M(new T.MeshStandardMaterial({ map: tex('lashes.webp'), color: 0x241a16, roughness: .9, transparent: true, depthWrite: false, side: T.DoubleSide })),
    };

    // the soft ends of the hair are a second, see-through pass over the solid one
    mats.wisps = M(mats.hair.clone()); Object.assign(mats.wisps, { alphaTest: .02, transparent: true, depthWrite: false });
    // her top has no sleeves: the cloth is cut along a plane at each shoulder
    const ARMHOLE = '0.26, 0.966', ARMHOLE_AT = '0.243';
    mats.cloth.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; transformed += normal * 0.004;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vRest.y > 0.2 && dot(vec2(vRest.y, abs(vRest.z)), vec2(${ARMHOLE})) > ${ARMHOLE_AT}) discard;`);
    };

    // ground shadow and the mat
    const ground = new T.Mesh(keep(new T.PlaneGeometry(12, 12)), M(new T.ShadowMaterial({ opacity: .2 })));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.006; ground.receiveShadow = true; scene.add(ground);
    const shape = new T.Shape(), mw = .93, mh = .33, mr = .035;
    shape.moveTo(-mw + mr, -mh); shape.lineTo(mw - mr, -mh); shape.quadraticCurveTo(mw, -mh, mw, -mh + mr); shape.lineTo(mw, mh - mr); shape.quadraticCurveTo(mw, mh, mw - mr, mh);
    shape.lineTo(-mw + mr, mh); shape.quadraticCurveTo(-mw, mh, -mw, mh - mr); shape.lineTo(-mw, -mh + mr); shape.quadraticCurveTo(-mw, -mh, -mw + mr, -mh);
    const matMat = M(new T.MeshStandardMaterial({ roughness: .96 }));
    const mat = new T.Mesh(keep(new T.ExtrudeGeometry(shape, { depth: .005, bevelEnabled: false, curveSegments: 6 })), matMat);
    mat.rotation.x = -Math.PI / 2; mat.position.y = -.005; mat.receiveShadow = true; mat.visible = floor; scene.add(mat);

    // the body: flat list of bones, each placed directly by the rig
    const outer = new T.Group(), body = new T.Group(); outer.add(body); scene.add(outer);
    const rig = makeRig(T, model), bones = model.bones.map(() => new T.Bone()); bones.forEach(b => body.add(b));
    const skel = keep(new T.Skeleton(bones, model.bones.map(b => new T.Matrix4().makeTranslation(-rig.R[b].x, -rig.R[b].y, -rig.R[b].z))));
    const meshes = {};
    for (const name in model.parts) {
      const p = model.parts[name], g = keep(new T.BufferGeometry());
      g.setAttribute('position', new T.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(p.nrm, 4), 3, 0, true));
      g.setAttribute('uv', new T.BufferAttribute(p.uv, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(p.si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(p.sw, 4, true));
      if (name === 'cloth') g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.n * 3), 3));
      if (p.blink) { g.morphAttributes.position = [new T.BufferAttribute(p.blink, 3)]; g.morphTargetsRelative = true; }
      g.setIndex(new T.BufferAttribute(p.idx, 1));
      const x = meshes[name] = new T.SkinnedMesh(g, mats[name]); x.frustumCulled = false; x.receiveShadow = true; x.castShadow = ['body', 'hair'].includes(name) || name === 'cloth';
      x.bind(skel, new T.Matrix4()); body.add(x);
      if (name === 'hair') { const y = new T.SkinnedMesh(g, mats.wisps); y.frustumCulled = false; y.renderOrder = 2; y.bind(skel, new T.Matrix4()); body.add(y); }
    }

    // the split between top and leggings, read once from the cloth's height on the standing body
    const clothTop = (() => { const p = model.parts.cloth, up = new Uint8Array(p.n); for (let i = 0; i < p.n; i++) up[i] = p.pos[i * 3 + 1] > .2 ? 1 : 0; return up; })();
    const SKIN_AVG = new T.Color('#d3a283');
    const paint = () => {
      const o = OUTFITS[look.outfit] || OUTFITS.sage, p = model.parts.cloth, col = meshes.cloth.geometry.attributes.color, c = new T.Color();
      const top = new T.Color(o.classic ? css('--pri') || '#3f6d5b' : o.top || '#888'), bottom = new T.Color(o.classic ? css('--deep') || '#26312d' : o.bottom || '#444');
      for (let i = 0; i < p.n; i++) {
        if (o.rainbow) { const f = Math.max(0, Math.min(.999, (p.pos[i * 3 + 1] + .78) / 1.3)) * (RAINBOW.length - 1), k = Math.floor(f); c.set(RAINBOW[k]).lerp(new T.Color(RAINBOW[k + 1]), f - k); }
        else c.copy(clothTop[i] ? top : bottom);
        c.toArray(col.array, i * 3);
      }
      col.needsUpdate = true;
      const s = new T.Color(SKINS[look.skin] || SKINS[1]); mats.body.color.setRGB(s.r / SKIN_AVG.r, s.g / SKIN_AVG.g, s.b / SKIN_AVG.b);
      const hair = new T.Color(o.hair || '#3b2a22'); mats.hair.color.copy(hair).multiplyScalar(2.6); mats.wisps.color.copy(mats.hair.color); mats.brows.color.copy(hair).multiplyScalar(1.4);
      matMat.color.set(o.classic ? css('--acc') || '#8fae9f' : o.mat);
    };

    let breathT = 0, blinkT = Math.random() * 3, lastDt = 1 / 60;
    const tmpA = new T.Vector3(), tmpB = new T.Vector3(), tmpQ = new T.Quaternion(), DOWN = new T.Vector3(0, -1, 0);
    // the ponytail: three links that swing and settle after each move, kept outside the head, the back and the floor
    const tail = [0, 1, 2, 3].map(() => new T.Vector3()), tailOld = tail.map(() => new T.Vector3()), seg = rig.R.tail1.distanceTo(rig.R.tail2); let tailOn = false;
    function stepTail(dt) {
      const { P, Q, R } = rig, anchor = tmpB.copy(R.tail1).sub(R.head).applyQuaternion(Q.head).add(P.head).clone();
      if (!tailOn) { tail.forEach((p, i) => { p.copy(anchor).addScaledVector(DOWN, seg * i); tailOld[i].copy(p); }); tailOn = true; for (let i = 0; i < 50; i++) relax(1 / 60); }
      relax(dt);
      function relax(h) {
        for (let i = 1; i < 4; i++) { const p = tail[i], o = tailOld[i]; tmpA.subVectors(p, o).multiplyScalar(.92).clampLength(0, .05); o.copy(p); p.add(tmpA); p.y -= 9.8 * h * h; }
        const skull = tmpA.copy(R.head).lerp(R.headTop, .5).sub(R.head).applyQuaternion(Q.head).add(P.head).clone();
        for (let it = 0; it < 6; it++) {
          tail[0].copy(anchor);
          for (let i = 1; i < 4; i++) {
            const p = tail[i]; tmpA.subVectors(p, tail[i - 1]).setLength(seg); p.copy(tail[i - 1]).add(tmpA);
            for (const [c, r] of [[skull, .125], [P.n1, .085], [P.sp1, .12], [P.sp2, .14]]) { tmpA.subVectors(p, c); const d = tmpA.length(); if (d < r) p.copy(c).addScaledVector(tmpA, r / (d || 1)); }
            if (p.y < floorY + .02) p.y = floorY + .02;
          }
        }
      }
      for (let i = 0; i < 3; i++) {
        const b = 'tail' + (i + 1); P[b].copy(tail[i]); tmpA.subVectors(tail[i + 1], tail[i]).normalize(); tmpB.set(0, -1, 0).applyQuaternion(Q.head);
        Q[b].copy(tmpQ.setFromUnitVectors(tmpB, tmpA)).multiply(Q.head);
      }
    }
    let floorY = 0; const centre = new T.Vector3();
    function draw(q) {
      const br = still ? 0 : Math.sin(breathT);
      if (!still) q = { ...q, ua1: q.ua1 - br * .4, ua2: q.ua2 - br * .4, h: q.h + Math.sin(breathT - .6) * .7 };
      rig.pose(q);
      const pts = rig.outline(); let lo = Infinity, hi = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const { out: p } of pts) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
      floorY = lo; stepTail(lastDt);
      model.bones.forEach((b, i) => { bones[i].position.copy(rig.P[b]); bones[i].quaternion.copy(rig.Q[b]); });
      const puff = 1 + br * .014; bones[model.bones.indexOf('sp2')].scale.set(puff, 1, 1 + br * .007); bones[model.bones.indexOf('sp3')].scale.set(1 + br * .008, 1, 1);
      body.position.set(-(x0 + x1) / 2, -lo, -(z0 + z1) / 2);
      const blink = blinkT % 4.6, shut = still ? 0 : blink < .18 ? Math.sin(blink / .18 * Math.PI) : 0;
      for (const n of ['body', 'lashes']) meshes[n].morphTargetInfluences[0] = Math.max(.2 + shut * .8, restful(q));
      centre.set(0, (hi - lo) / 2, 0);
      return { pts, h: hi - lo };
    }
    // eyes close by themselves when she lies on her back or folds into a resting shape
    const restful = q => q.cP > .8 && Math.abs(q.t + 90) < 12 && q.th1 < 120 ? 1 : 0;

    // camera orbit
    let yaw = 0, pitch = 0, dragging = false, lastX = 0, lastY = 0, lastTouch = 0, zoom = 1, lastTap = 0;
    if (interactive) {
      canvas.style.touchAction = 'pan-y';
      canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); el.classList.add('touched');
        const n = performance.now(); if (n - lastTap < 320) { yaw = 0; pitch = 0; zoom = 1; } lastTap = n; });
      canvas.addEventListener('pointermove', e => {
        if (!dragging) return;
        yaw -= (e.clientX - lastX) * .011; pitch = Math.max(-.15, Math.min(1.2, pitch + (e.clientY - lastY) * .006));
        lastX = e.clientX; lastY = e.clientY; lastTouch = performance.now();
      });
      const up = () => { dragging = false; lastTouch = performance.now(); };
      canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.4, Math.min(1.6, zoom * (e.deltaY > 0 ? 1.08 : .93))); }, { passive: false });
    }

    let w = 0, h = 0;
    const resize = () => {
      const bw = el.clientWidth, bh = el.clientHeight; if (!bw || !bh || (bw === w && bh === h)) return;
      w = bw; h = bh; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el);
    const themeObs = new MutationObserver(paint); themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] });
    const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', paint); lookListeners.add(paint);
    let visible = true;
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }); io.observe(el);

    const target = new T.Vector3(0, .8, 0); let dist = 0, raf = 0, attached = false, lastNow = performance.now(), fitW = 0, fitH = 0;
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!el.isConnected) { if (attached) dispose(); return; }
      attached = true;
      const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now; lastDt = dt || 1 / 60;
      if (!visible || document.hidden) return;
      resize(); if (!w) return;
      if (dur) {
        const x = Math.min(1, (now - t0) / dur), q = {};
        for (const k of KEYS3) { const d = LAG[k] || 0, xk = Math.max(0, Math.min(1, (x - d) / (1 - .22))); q[k] = from[k] + (to[k] - from[k]) * ease(xk); }
        cur = q; if (x >= 1) { cur = to; dur = 0; resolveMorph && resolveMorph(); resolveMorph = null; }
      }
      breathT += dt * (Math.PI * 2 / 8); blinkT += dt;
      outer.scale.x = mir ? -1 : 1;
      const { pts, h: tall } = draw(cur);
      if (!dragging && !still && now - lastTouch > 4000) { yaw += (0 - yaw) * Math.min(1, dt * .8); pitch += (0 - pitch) * Math.min(1, dt * .8); }
      const a = (rad(cur.view) + yaw * (mir ? -1 : 1)) * (mir ? -1 : 1), rx = Math.cos(a), rz = -Math.sin(a), tilt = Math.min(1.35, rad(cur.pit) + pitch);
      // frame her as seen from where the camera stands
      let half = 0; for (const { out: p } of pts) half = Math.max(half, Math.abs(((p.x + body.position.x) * (mir ? -1 : 1)) * rx + (p.z + body.position.z) * rz));
      const tanV = Math.tan(rad(cam.fov) / 2), k = dist ? Math.min(1, dt * 4) : 1, kUp = dist ? Math.min(1, dt * 14) : 1;   // zoom out fast, so raised hands are never cut
      fitW += (half - fitW) * (half > fitW ? kUp : k); fitH += (tall - fitH) * (tall > fitH ? kUp : k);
      const need = Math.max((fitH / 2 * Math.cos(tilt) + .25 * Math.sin(tilt) + .1) / tanV, (Math.max(fitW, .42) + .1) / (tanV * cam.aspect)) * zoom + fitW * .55;
      dist += (need - dist) * (need > dist ? kUp : k); { const ty = fitH * .49; target.y += (ty - target.y) * (ty > target.y ? kUp : k); }
      cam.position.set(Math.sin(a) * Math.cos(tilt) * dist, target.y + Math.sin(tilt) * dist, Math.cos(a) * Math.cos(tilt) * dist); cam.lookAt(target);
      // the window light stays to the viewer's left, so every pose is lit the same way
      sun.position.set(Math.sin(a - .75) * 3, 3.6, Math.cos(a - .75) * 3); rim.position.set(Math.sin(a + 2.5) * 3, 2, Math.cos(a + 2.5) * 3);
      renderer.render(scene, cam);
    }
    paint();
    raf = requestAnimationFrame(frame);

    function dispose() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); themeObs.disconnect(); mq.removeEventListener?.('change', paint); lookListeners.delete(paint);
      bin.forEach(x => x.dispose());
      renderer.dispose(); renderer.forceContextLoss?.(); canvas.remove();
      if (resolveMorph) { resolveMorph(); resolveMorph = null; }
    }
    return { dispose, scene, cam, renderer, rig, body };
  }
  return api;
}
