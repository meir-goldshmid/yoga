// Poses a real human mesh (model/woman.bin, baked by tools/bake-figure.py from MakeHuman's CC0 assets).
// The pose angles are the same absolute side-view angles as figure.js, plus the sideways ones from pose3d.js.
import { full, joints, BASE } from './figure.js';
import { extra3d } from './pose3d.js';

const EXTRA = ['yaw', 'tw', 'hy', 'py', 'side', 'ub1', 'ub2', 'fb1', 'fb2', 'tb1', 'tb2', 'sb1', 'sb2', 'ph1', 'ph2', 'ps'];
const CONTACT = ['cP', 'cH1', 'cH2', 'cF1', 'cF2', 'cK1', 'cK2'];
export const DEFAULT_VIEW = 35, DEFAULT_PIT = 7.5;
export const KEYS3 = [...Object.keys(BASE), 'f1', 'f2', ...EXTRA, ...CONTACT, 'view', 'pit'];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/** All numbers the 3D figure needs for a pose, including which parts rest on the floor (read off the side view). */
export function full3(pose) {
  const d = extra3d(pose) || {}, q2 = full(pose), j = joints(pose), q = {};
  const low = (...ps) => 1 - smooth(3, 9, 171 - Math.max(...ps.map(p => p[1])));
  q.cP = low(j.pelvis);
  for (const s of [1, 2]) { q['cH' + s] = low(j['w' + s]); q['cF' + s] = low(j['a' + s], j['t' + s]); q['cK' + s] = low(j['k' + s]); }
  for (const k of EXTRA) q[k] = 0;
  Object.assign(q, q2, { view: DEFAULT_VIEW, pit: DEFAULT_PIT }, d);
  for (const s of [1, 2]) if (d['sh' + s] != null && d['f' + s] == null && pose['f' + s] == null) q['f' + s] = q['sh' + s] + 90;
  return q;
}

/** Loads the mesh once: { bones, joints, parts: { name: { pos, nrm, uv, si, sw, idx, blink } } } */
let modelP = null;
export const loadModel = () => modelP || (modelP = fetch(new URL('../model/woman.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('model'); return r.arrayBuffer(); }).then(buf => {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n;
  for (const k in head.parts) {
    const p = head.parts[k], q = new Uint16Array(buf, o + p.pos, p.n * 4), pos = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = q[i * 4 + a] / 65535 * p.span + p.lo[a];
    head.parts[k] = { n: p.n, pos, nrm: new Int8Array(buf, o + p.nrm, p.n * 4), uv: new Uint16Array(buf, o + p.uv, p.n * 2), si: new Uint8Array(buf, o + p.si, p.n * 4), sw: new Uint8Array(buf, o + p.sw, p.n * 4), idx: new Uint16Array(buf, o + p.idx, p.i) };
    if (p.blink) {
      const d = new Float32Array(p.n * 3), ids = new Uint16Array(buf, o + p.blink.ids, p.blink.n), v = new Int16Array(buf, o + p.blink.d, p.blink.n * 3);
      ids.forEach((id, i) => { for (let a = 0; a < 3; a++) d[id * 3 + a] = v[i * 3 + a] / 1e6; }); head.parts[k].blink = d;
    }
  }
  return head;
}).catch(e => { modelP = null; throw e; }));

/** Turns pose numbers into a position and rotation per bone. */
export function makeRig(T, model) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180;
  const R = {}; for (const k in model.joints) R[k] = V(...model.joints[k]);
  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), m4 = new T.Matrix4();
  const P = {}, Q = {}; for (const b of model.bones) { P[b] = V(); Q[b] = new T.Quaternion(); }
  const rz = a => new T.Quaternion().setFromAxisAngle(Z, a * D), ry = a => new T.Quaternion().setFromAxisAngle(Y, a * D), rx = a => new T.Quaternion().setFromAxisAngle(X, a * D);
  const perp = (v, d) => v.clone().addScaledVector(d, -v.dot(d));
  // A limb frame: where it points, and which way its front faces.
  const frame = (dir, front) => { const f = perp(front, dir).normalize(), u = dir.clone().negate(); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(f, u, V().crossVectors(f, u))); };
  const rel = (dir, front, rest) => frame(dir, front).multiply(rest.clone().invert());
  const dirOf = (a, b, s) => V(0, -Math.cos(b * D), s * Math.sin(b * D)).applyQuaternion(rz(a));
  const sgn = s => s === 1 ? 1 : -1;
  const rest = {};
  for (const s of [1, 2]) {
    const ua = V().subVectors(R['fa' + s], R['ua' + s]), fa = V().subVectors(R['hand' + s], R['fa' + s]), th = V().subVectors(R['sh' + s], R['th' + s]), sh = V().subVectors(R['foot' + s], R['sh' + s]);
    const l = { ua: ua.length(), fa: fa.length(), th: th.length(), sh: sh.length() }; [ua, fa, th, sh].forEach(v => v.normalize());
    const n = V().crossVectors(ua, fa).normalize();
    const fing = V().subVectors(R['palm' + s], R['hand' + s]).normalize(), thumb = V().subVectors(R['thumbSide' + s], R['pinkySide' + s]);
    rest[s] = { l, ua: frame(ua, V().crossVectors(n, ua)), fa: frame(fa, V().crossVectors(n, fa)), th: frame(th, X), sh: frame(sh, X), faDir: fa, hand: frame(fing, thumb) };
  }
  const SPINE = ['sp5', 'sp4', 'sp3', 'sp2', 'sp1'], AT = [.05, .25, .48, .72, .95];
  const child = (b, p) => P[b].copy(R[b]).sub(R[p]).applyQuaternion(Q[p]).add(P[p]);

  function trunk(q) {
    const beta = Math.atan(q.c / 25) / D * 1.35, twy = s => q.yaw + q.py * (1 - s) + q.tw * s;
    const at = s => rz((q.t - 180) * (1 - q.ps * Math.max(0, 1 - s * 1.5)) + (1 - 2 * s) * beta).multiply(ry(twy(s)));
    P.pelvis.set(0, 0, 0); Q.pelvis.copy(at(0));
    let prev = 'pelvis';
    SPINE.forEach((b, i) => { child(b, prev); Q[b].copy(at(AT[i])); prev = b; });
    const headQ = rz(q.h - 180).multiply(ry(q.yaw + q.tw + q.hy)).multiply(rx(q.side));
    child('n1', 'sp1'); Q.n1.copy(Q.sp1).slerp(headQ, .35); child('n2', 'n1'); Q.n2.copy(Q.sp1).slerp(headQ, .7); child('head', 'n2'); Q.head.copy(headQ);
  }
  const dirs = { 1: {}, 2: {} };
  function shoulder(s) {
    const k = sgn(s), ua = dirs[s].ua, up = Y.clone().applyQuaternion(Q.sp1), fwd = X.clone().applyQuaternion(Q.sp1);
    child('cl' + s, 'sp1'); Q['cl' + s].copy(Q.sp1).multiply(rx(-k * 24 * smooth(-.1, 1, ua.dot(up)))).multiply(ry(k * 14 * clamp(ua.dot(fwd), -.6, 1)));
    child('shd' + s, 'cl' + s);
  }
  function arm(s, q) {
    const d = dirs[s], r = rest[s], f0 = X.clone().applyQuaternion(ry(q.yaw + q.tw)).applyQuaternion(rz(q['ua' + s]));
    let n = V().crossVectors(d.ua, f0); if (n.lengthSq() < .01) n.copy(Z); n.normalize();
    const nb = V().crossVectors(d.ua, d.fa), bend = nb.length(), w = smooth(.15, .5, d.ua.dot(d.fa) < 0 ? 1 : bend);
    const n1 = n.clone(); if (bend > 1e-3) { n1.lerp(nb.normalize(), w); if (n1.lengthSq() < .02) n1.copy(nb); n1.normalize(); }
    const half = n.clone().add(n1); if (half.lengthSq() < .05) half.copy(n1);
    const Qa = rel(d.ua, V().crossVectors(half, d.ua), r.ua);
    shoulder(s); Q['shd' + s].copy(Q['cl' + s]).slerp(Qa, .3);
    Q['ua' + s].copy(Qa); Q['uu' + s].copy(rel(d.ua, V().crossVectors(n1, d.ua), r.ua)); Q['fa' + s].copy(rel(d.fa, V().crossVectors(n1, d.fa), r.fa));
    child('ua' + s, 'shd' + s);
  }
  function armChain(s) { child('uu' + s, 'ua' + s); child('fa' + s, 'uu' + s); child('ff' + s, 'fa' + s); child('hand' + s, 'ff' + s); }
  function leg(s, q) {
    const d = dirs[s], r = rest[s], f0 = X.clone().applyQuaternion(ry(q.yaw + q.py)).applyQuaternion(rz(q['th' + s]));
    let n = V().crossVectors(d.th, f0); if (n.lengthSq() < .01) n.copy(Z); n.normalize();
    const nb = V().crossVectors(d.sh, d.th), w = smooth(.15, .5, d.th.dot(d.sh) < 0 ? 1 : nb.length()), n1 = n.clone();
    if (nb.length() > 1e-3) { nb.normalize(); if (nb.dot(n) > -.45) n1.lerp(nb, w).normalize(); }
    d.n = n1;
    Q['th' + s].copy(rel(d.th, V().crossVectors(n.clone().add(n1).normalize(), d.th), r.th)); Q['tt' + s].copy(rel(d.th, V().crossVectors(n1, d.th), r.th));
    Q['sh' + s].copy(rel(d.sh, V().crossVectors(n1, d.sh), r.sh)); Q['ss' + s].copy(Q['sh' + s]);
    child('th' + s, 'pelvis'); child('tt' + s, 'th' + s); child('sh' + s, 'tt' + s); child('ss' + s, 'sh' + s); child('foot' + s, 'ss' + s);
  }
  const isFlat = (s, q) => q['cF' + s] * smooth(.35, .6, -dirs[s].sh.y) * (1 - smooth(22, 40, Math.abs(Math.abs(q['f' + s]) - 90)));
  function foot(s, q) {
    const flat = isFlat(s, q), front = V().crossVectors(dirs[s].n, dirs[s].sh), k = V(front.x, 0, front.z);
    const bend = clamp(q['f' + s] - q['sh' + s] - 90, -290, 290), wrap = ((bend + 540) % 360) - 180;
    Q['foot' + s].copy(Q['ss' + s]).multiply(rz(clamp(wrap, -68, 32)));
    if (flat > 0) { if (k.lengthSq() < .01) k.copy(X); k.normalize(); Q['foot' + s].slerp(new T.Quaternion().setFromRotationMatrix(m4.makeBasis(k, Y, V().crossVectors(k, Y))), flat); }
    const pitch = X.clone().applyQuaternion(Q['foot' + s]).y;                       // tucked toes spread on the floor
    child('toe' + s, 'foot' + s); Q['toe' + s].copy(Q['foot' + s]).multiply(rz(62 * smooth(.3, .85, -pitch) * q['cF' + s] * smooth(.1, .4, -dirs[s].sh.y + .35)));
  }
  const solve = (o, t, l1, l2, knee) => {                                            // two-bone reach, keeping the bend direction
    const v = V().subVectors(t, o), full = (l1 + l2) * .9995;
    if (v.length() > full) { const dy = clamp(v.y, -full, full), hz = Math.hypot(v.x, v.z) || 1e-6, k = Math.sqrt(full * full - dy * dy) / hz; v.set(v.x * k, dy, v.z * k); }
    const d = clamp(v.length(), Math.abs(l1 - l2) + .01, full), u = v.clone().normalize(), pole = perp(V().subVectors(knee, o), u);
    if (pole.lengthSq() < 1e-6) pole.copy(perp(X, u)); pole.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), k = o.clone().addScaledVector(u, a).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
    return [V().subVectors(k, o).normalize(), o.clone().addScaledVector(u, d).sub(k).normalize()];
  };
  const footNeed = (s, q) => {                                                       // how far this foot (or knee) is from the floor
    const flat = isFlat(s, q), a = P['foot' + s].y - .062, b = Math.min(P['toe' + s].y - .018, P['foot' + s].y - .04); return a * flat + b * (1 - flat);
  };

  function pose(q0) {
    const q = { ...q0 };
    const setDirs = () => { for (const s of [1, 2]) { const k = sgn(s); for (const [n, b] of [['ua', 'ub'], ['fa', 'fb'], ['th', 'tb'], ['sh', 'sb']]) dirs[s][n] = dirOf(q[n + s], q[b + s], k); } };
    const run = () => { trunk(q); for (const s of [1, 2]) { arm(s, q); armChain(s); leg(s, q); foot(s, q); } };
    setDirs(); run();
    // Hands and feet both down: tip the whole body a little so both really touch.
    const cH = Math.max(q.cH1, q.cH2), legC = s => Math.max(q['cF' + s], q['cK' + s]), cL = Math.max(legC(1), legC(2)), hw = cH * cL * (1 - q.cP);
    const need = () => {
      let h = 0, hx = 0, hs = 0, l = 0, lx = 0, ls = 0;
      for (const s of [1, 2]) {
        const a = q['cH' + s], b = q['cF' + s], c = q['cK' + s];
        h += (P['hand' + s].y - .04) * a; hx += P['hand' + s].x * a; hs += a;
        l += footNeed(s, q) * b * (1 - c) + (P['sh' + s].y - .062) * c; lx += P['foot' + s].x * b * (1 - c) + P['sh' + s].x * c; ls += b * (1 - c) + c;
      }
      return { h: hs ? h / hs : 0, hx: hs ? hx / hs : 0, l: ls ? l / ls : 0, lx: ls ? lx / ls : 0, hs, ls };
    };
    if (hw > .01) for (let i = 0; i < 3; i++) {
      const e = need(), dx = e.hx - e.lx; if (Math.abs(dx) < .3) break;
      const tip = clamp(-(e.h - e.l) / dx, -.2, .2) / D * hw;
      for (const k of ['t', 'h', 'ua1', 'ua2', 'fa1', 'fa2', 'th1', 'th2', 'sh1', 'sh2']) q[k] += tip;
      setDirs(); run();
    }
    // The floor height, then reach for it with whatever should be touching it.
    const e = need(), wP = q.cP * 4, tot = wP + e.ls * (1 - q.cP * .9) + (e.ls < .2 ? e.hs * .5 : 0);
    if (tot > .05) {
      const floor = ((P.pelvis.y - .105) * wP + e.l * e.ls * (1 - q.cP * .9) + (e.ls < .2 ? e.h * e.hs * .5 : 0)) / tot;
      for (const s of [1, 2]) {
        const r = rest[s].l, c = q['cF' + s] * (1 - q['cK' + s]);
        if (c > .01) { const t = P['foot' + s].clone(); t.y -= clamp(footNeed(s, q) - floor, -.2, .2) * c; [dirs[s].th, dirs[s].sh] = solve(P['th' + s], t, r.th, r.sh, P['sh' + s]); leg(s, q); foot(s, q); }
        const ch = q['cH' + s];
        if (ch > .01) { const t = P['hand' + s].clone(); t.y -= clamp(P['hand' + s].y - .04 - floor, -.22, .22) * ch; [dirs[s].ua, dirs[s].fa] = solve(P['ua' + s], t, r.ua, r.fa, P['fa' + s]); arm(s, q); armChain(s); }
      }
    }
    for (const s of [1, 2]) hand(s, q);
    return { P, Q };
  }
  function hand(s, q) {
    const k = sgn(s), d = dirs[s], H = Q['hand' + s], F = Q['fa' + s], ff = Q['ff' + s]; H.copy(F);
    const w = Math.max(q['cH' + s], q['ph' + s]);
    if (w > .01) {                                                                   // palm flat, fingers forward
      const fing = V(d.fa.x + .55 * (Math.abs(d.fa.x) < .85 ? 1 : 0), 0, d.fa.z * .6).normalize(), thumb = V().crossVectors(Y, fing).multiplyScalar(k);
      H.slerp(frame(fing, thumb).multiply(rest[s].hand.clone().invert()), w);
    }
    // share the wrist's turn with the forearm so the skin does not wring
    const t = F.clone().invert().multiply(H), p = V(t.x, t.y, t.z).dot(rest[s].faDir), tw = new T.Quaternion(rest[s].faDir.x * p, rest[s].faDir.y * p, rest[s].faDir.z * p, t.w).normalize();
    ff.copy(F).multiply(new T.Quaternion().slerp(tw, .55)); child('hand' + s, 'ff' + s);
  }

  // A few hundred skin points: enough to know the outline and what touches the floor.
  const probes = [];
  for (const n of ['body', 'cloth']) { const p = model.parts[n], step = n === 'body' ? 31 : 9; for (let i = 0; i < p.n; i += step) probes.push({ p: V(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]), b: [0, 1, 2, 3].map(k => [model.bones[p.si[i * 4 + k]], p.sw[i * 4 + k] / 255]).filter(x => x[1] > .02), out: V() }); }
  const tmp = V();
  function outline() { for (const o of probes) { o.out.set(0, 0, 0); for (const [b, w] of o.b) o.out.addScaledVector(tmp.copy(o.p).sub(R[b]).applyQuaternion(Q[b]).add(P[b]), w); } return probes; }
  return { R, P, Q, pose, outline };
}
