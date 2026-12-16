// What the side-view pose angles cannot say: turning, twisting and how far the limbs open to the sides (degrees).
// yaw: the whole body turns (90 = chest to the side of the mat) · tw: chest twist · hy: head turn · py: pelvis turn
// ub/fb/tb/sb + side: upper arm / forearm / thigh / shin opens outward (negative = across the body) · ph: palm turned down · ps: how much the pelvis stays upright in a side bend · view/pit: camera angle and height
// Plain angle names (t, th1, f1...) replace the 2D value for the 3D figure only.
import { POSES } from './poses.js';
const both = (k, v) => ({ [k + 1]: v, [k + 2]: v });
const SIDEWAYS = { yaw: 90, view: 158 };
const CROSSED = { th1: 80, th2: 80, ...both('tb', 52), sh1: -82, sh2: -82, ...both('sb', -66), f1: -60, f2: -60, ua1: 8, ua2: 8, fa1: 46, fa2: 46, ...both('ub', 28), ...both('fb', 10), ...both('ph', 1), view: 46, pit: 11 };
const SOLES = { th1: 84, th2: 84, ...both('tb', 50), sh1: -84, sh2: -84, ...both('sb', -80), f1: -20, f2: -20, cH1: 0, cH2: 0, view: 52, pit: 13 };
const ON_THIGHS = { ua1: -4, ua2: -4, fa1: 66, fa2: 66, ...both('ub', 10), ...both('fb', -4), ...both('ph', 1) };
const KNEELING = { ...both('tb', 8), ...both('sb', -2), ...ON_THIGHS, view: 46 };
const PRAYER = { ...both('ub', 12), ...both('fb', -38) };

export const D3 = {
  upsalute: both('ub', 4), downdog: both('ub', 6), threeleg: both('ub', 6),
  fold: { t: 22, h: 14, ua1: 12, ua2: 12, fa1: 4, fa2: 4, ...both('ub', 6) },
  child: { t: 90, h: 72, c: 7, th1: 76, th2: 76, sh1: -90, sh2: -90, ...both('tb', 16), ...both('sb', -10), ua1: 82, ua2: 82, fa1: 88, fa2: 88, ...both('ub', 8), cP: 0, cH1: 1, cH2: 1, pit: 11 }, puppy: both('ub', 6),
  threadneedle: { tw: 55, ub1: -12 },
  cobra: { ...both('ub', 8), view: 50 }, bow: { ...both('tb', 10), ...both('sb', 4) }, locust: both('ub', 12),
  w1: both('ub', 4), w2: { ...SIDEWAYS, hy: -78 }, reverse: { ...SIDEWAYS, hy: -20 },
  triangle: { ...SIDEWAYS, hy: -30, view: 172, cH1: 0, ps: .6, th1: 45, sh1: 45, th2: -32, sh2: -32 }, sideangle: { ...SIDEWAYS, ps: .5, hy: -20 }, halfmoon: { ...SIDEWAYS, hy: -20 },
  revtriangle: { tw: -75, cH2: 0 }, revchair: { tw: -50, ...both('tb', -2) }, lungetwist: { tw: -70 },
  widefold: { t: 26, h: 18, c: 4, th1: 4, th2: 4, sh1: 4, sh2: 4, f1: 94, f2: 94, ...both('tb', 32), ...both('sb', 32), ua1: 5, ua2: 5, fa1: -10, fa2: -10, ...both('ub', 6), view: 62 },
  goddess: { ...SIDEWAYS, view: 178 }, skandasana: { ...SIDEWAYS, view: 170, ua1: 30, ua2: -30, fa1: 150, fa2: -150, hy: 0 },
  tree: { th1: 12, sh1: -8, tb1: 62, sb1: -58, f1: 40, ua1: 178, ua2: 178, fa1: 184, fa2: 184, ub1: 8, ub2: 8, fb1: -34, fb2: -34, view: 62 },
  dancer: { tb1: 4, th1: -84, sh1: -192, f1: -120, ua1: -97, fa1: -99, ub1: -4 }, eagle: { tb1: -14, sb1: -10, ub1: -22, fb1: -6, ub2: -24, fb2: -2, view: 55 },
  handtotoe: { ub2: 25, fb2: -30 }, crow: { ...both('tb', 26), ...both('sb', -16), view: 52 },
  lowlunge: both('ub', 4), quadlunge: { sh2: 138, f2: 200 }, pigeon: { th1: 84, tb1: 28, sh1: -78, sb1: -58, f1: -30, ub1: 8, ub2: 8, view: 46 }, lizard: { tb1: 14, sb1: 2 },
  frog: { th1: 30, th2: 30, ...both('tb', 58), ...both('sb', 6), view: 62, pit: 22 },
  seatedfold: { t: 108, ua1: 78, ua2: 78, fa1: 82, fa2: 82, pit: 10 },
  headknee: { t: 108, ua1: 78, ua2: 78, fa1: 82, fa2: 82, th2: 84, tb2: 58, sh2: -82, sb2: -72, f2: -40, view: 62, pit: 16 },
  easy: CROSSED, halflotus: { ...CROSSED, sh1: -96, sb1: -62 }, neck: { ...CROSSED, h: 180, side: 24 },
  cowface: { ...both('tb', -10), sh1: -80, sh2: -86, sb1: 48, sb2: 48, f1: -60, f2: -60, ub1: 10, fb1: -30, ub2: 8, fb2: -34, view: 52 },
  hero: { ...ON_THIGHS, ...both('tb', 3), ...both('sb', 12), view: 46 }, vajra: { ...KNEELING }, reclinedhero: { th1: 92, th2: 92, sh1: -88, sh2: -88, ...both('sb', 15), ...both('ub', 12), pit: 15 },
  butterfly: { ...SOLES, ua1: 22, ua2: 22, fa1: 38, fa2: 38, ...both('ub', 12), ...both('fb', -32) },
  reclinedbutterfly: { ...SOLES, ...both('ub', 28), ...both('fb', 20), view: 40, pit: 24 },
  upavistha: { ...both('tb', 48), ...both('sb', 48), ...both('ub', 4), view: 58 },
  twist: { tw: -50, hy: -20, h: 180, ua1: -32, fa1: -22, ub1: 8, ua2: 62, fa2: 70, ub2: -26, fb2: -34, tb1: -10, view: 44 },
  kneeschest: { th1: -164, th2: -166, sh1: 42, sh2: 40, ua1: 128, ua2: 128, fa1: 100, fa2: 100, ...both('ub', 10), ...both('fb', -22), pit: 12 }, fish: { pit: 11 }, deadbug: both('ub', 4),
  happybaby: { ...both('tb', 34), ...both('sb', 6), ...both('ub', 14), ...both('fb', 10), pit: 12 },
  supinetwist: { pit: 26,  py: -52, ua1: 85, ua2: 85, fa1: 85, fa2: 85, ...both('ub', 78), ...both('fb', 80), th1: 92, th2: 92, tb1: 72, tb2: -66, sh1: 88, sh2: 88, sb1: 4, sb2: -4, hy: -40, view: 40 },
  squat: { th1: 124, th2: 124, cP: 0, ...both('tb', 34), ...both('sb', 8), ...PRAYER, view: 52 }, sideplank: { ...SIDEWAYS, hy: -10 },
  wildthing: { tw: -30 }, corpse: { view: 42, pit: 24, ...both('tb', 9), ...both('sb', 9), ...both('ub', 26), ...both('fb', 24) },
  bridge: { ua1: 70, ua2: 70, fa1: 84, fa2: 84, ...both('ub', 8), cH1: 1, cH2: 1 }, plow: { ua1: 72, ua2: 72, fa1: 86, fa2: 86, cH1: 1, cH2: 1 }, legswall: both('ub', 30), shoulderstand: { fa1: -138, fa2: -138, ...both('ub', 6), ...both('fb', -10) }, camel: both('ub', 6),
  sidelying: { yaw: -90, th1: 92, tb1: 42, sh1: 90, sb1: -38, th2: 92, tb2: -34, sh2: 90, sb2: 38, ua1: 92, ub1: 62, fa1: 92, fb1: 70, ua2: -84, ub2: -20, fa2: -86, fb2: 10, f1: 130, f2: 130, view: 18, pit: 14 },
};
const byPose = new Map(POSES.map(p => [p.pose, D3[p.id]]));
export const extra3d = pose => byPose.get(pose) || null;
