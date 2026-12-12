// Builds a sensible practice from the pose library: settle → warm up → standing → focus → floor → cool down → rest.
import { POSES, byId } from './poses.js';
import { hits } from './muscles.js';

export const FOCI = {
  full: ['🌀', 'כל הגוף'], back: ['🌿', 'גב'], hips: ['🦋', 'ירכיים'], core: ['💪', 'ליבה'], legs: ['🦵', 'רגליים'],
  shoulders: ['🙆‍♀️', 'כתפיים וחזה'], balance: ['🦩', 'איזון'], calm: ['🌙', 'רוגע ושינה'], energy: ['⚡', 'אנרגיה'],
};
const FOCUS_TAGS = { full: [], back: ['back'], hips: ['hips', 'flex'], core: ['core'], legs: ['legs', 'flex'], shoulders: ['shoulders', 'chest'],
  balance: ['balance'], calm: ['calm'], energy: ['energy'] };

function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; }; }

/** Returns [[poseId, sec], ...]. minutes: target length; level: 1-3; prenatal hides flagged poses. */
export function generate({ minutes = 20, focus = 'full', level = 1, prenatal = false, seed = Date.now(), areas = [] }) {
  if (areas.length) focus = 'areas';
  const R = rng(seed), budget = minutes * 60;
  const ok = p => p && p.level <= level && !(prenatal && p.preg);
  const tags = FOCUS_TAGS[focus] || [];
  let strict = false;
  const score = p => areas.length ? 1 + hits(p.id, areas) * 2.6 + R() * 1.5 : (tags.length && (p.focus || []).some(t => tags.includes(t)) ? 3 : 1) + R() * 1.5;
  const pick = (test, n, used) => POSES.filter(p => ok(p) && test(p) && (!strict || hits(p.id, areas)) && !used.has(p.id) && !['corpse', 'mountain', 'easy', 'child'].includes(p.id))
    .map(p => [p, score(p)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
  const sideMul = p => p.sided ? 2 : 1;
  const holdFor = p => {
    const base = focus === 'calm' ? Math.max(p.hold, 45) : focus === 'energy' ? Math.min(p.hold, 25) : p.hold;
    return Math.round(Math.max(8, Math.min(120, base * (minutes >= 30 ? 1.2 : minutes <= 10 ? .7 : 1))) / 5) * 5;
  };

  const rest = Math.min(300, Math.max(60, budget * .1));
  const open = [['easy', minutes <= 10 ? 30 : 60]];
  const warm = [['table', 10], ['cat', 8], ['cow', 8], ['cat', 8], ['cow', 8], ['child', 25]].filter(([id]) => ok(byId[id]));
  if (focus !== 'calm' && ok(byId.downdog)) warm.push(['downdog', 25]);
  const sunRound = [['mountain', 8], ['upsalute', 6], ['fold', 8], ['halflift', 5], ['plank', 8], ['cobra', 6], ['downdog', 15], ['fold', 8], ['upsalute', 6]]
    .filter(([id]) => ok(byId[id]));
  const close = [['kneeschest', 30], ['supinetwist', 40]].filter(([id]) => ok(byId[id]));
  const end = [['corpse', Math.round(rest)]];

  const fixed = [...open, ...warm, ...close, ...end];
  let used = new Set(fixed.map(s => s[0])), left = budget - fixed.reduce((a, [id, s]) => a + s * sideMul(byId[id]), 0);
  const out = { stand: [], floor: [] };
  if ((focus === 'energy' || focus === 'full' || focus === 'core') && minutes >= 20) {
    for (let r = 0; r < (minutes >= 40 ? 2 : 1); r++) { out.stand.push(...sunRound.map(x => [...x])); left -= sunRound.reduce((a, s) => a + s[1], 0); }
  }
  // Split what's left between standing/balance work and floor work, weighted by the focus.
  const isStanding = p => ['stand', 'balance'].includes(p.cat) || UPRIGHT.has(p.id);
  // for chosen body areas, split by where the matching poses are (standing or on the floor)
  const match = areas.length ? POSES.filter(p => ok(p) && hits(p.id, areas)) : [];
  const standShare = areas.length ? Math.max(.15, Math.min(.7, match.filter(isStanding).length / (match.length || 1))) : { calm: .15, hips: .4, back: .4, legs: .55, balance: .7, core: .5, energy: .65, shoulders: .45, full: .55 }[focus] ?? .5;
  const picked = [];
  const fill = (test, share, bucket) => {
    let room = left * share;
    for (const p of pick(test, 40, used)) {
      const sec = holdFor(p), cost = sec * sideMul(p) + 4;
      if (cost > room) continue;
      const st = [p.id, sec]; bucket.push(st); picked.push(st); used.add(p.id); room -= cost;
      if (room < 15) break;
    }
  };
  // with enough matching poses, use only those (holding them longer) instead of padding with unrelated ones
  strict = match.length >= 8;
  const before = left;
  fill(p => isStanding(p) && (focus !== 'balance' || p.cat === 'balance' || R() < .5), standShare, out.stand);
  left = before - out.stand.reduce((a, [id, s]) => a + s * sideMul(byId[id]), 0);
  fill(p => !isStanding(p) && (focus === 'calm' ? ['rest', 'seated', 'hips', 'floor'] : ['core', 'back', 'hips', 'seated', 'floor']).includes(p.cat), 1, out.floor);

  // Not enough different poses to fill a long practice: hold the chosen ones longer (up to 2.5x).
  const cost = st => st.reduce((a, [id, sec]) => a + sec * sideMul(byId[id]), 0);
  const all = () => [...fixed, ...out.stand, ...out.floor];
  const short = budget - cost(all());
  if (short > 30 && picked.length) {
    const f = Math.min(2.5, 1 + short / cost(picked));
    for (const st of picked) st[1] = Math.min(180, Math.round(st[1] * f / 5) * 5);
  }
  // still short (few matching poses at this level): top up with other poses, matching ones already come first
  if (strict && budget - cost(all()) > 90) {
    strict = false; const gap = budget - cost(all());
    left = gap; fill(p => isStanding(p), standShare, out.stand);
    left = budget - cost(all()); fill(p => !isStanding(p) && ['core', 'back', 'hips', 'seated', 'floor', 'rest'].includes(p.cat), 1, out.floor);
  }
  // Standing work: optional sun salutations, then poses from the simplest to balances; starts and ends in mountain.
  const sun = out.stand.filter(st => !picked.includes(st)), rest2 = out.stand.filter(st => picked.includes(st)).sort((a, b) => standRank(byId[a[0]]) - standRank(byId[b[0]]));
  const standAll = [...sun, ...rest2];
  const stand = standAll.length ? [...(standAll[0][0] === 'mountain' ? [] : [['mountain', 12]]), ...standAll, ['mountain', 10]] : [];
  for (let i = stand.length - 1; i > 0; i--) if (stand[i][0] === stand[i - 1][0]) { stand[i - 1][1] += stand[i][1]; stand.splice(i, 1); }
  const floor = out.floor.sort((a, b) => order(byId[a[0]]) - order(byId[b[0]]));
  return [...open, ...warm, ...stand, ...(floor.length ? [['child', 20]] : []), ...floor, ...close, ...end];
}
const UPRIGHT = new Set(['chair', 'goddess', 'squat']);
const STAND_ORDER = ['upsalute', 'fold', 'halflift', 'widefold', 'chair', 'highlunge', 'w1', 'w2', 'reverse', 'sideangle', 'triangle', 'pyramid', 'goddess', 'threeleg', 'squat'];
const standRank = p => { const i = STAND_ORDER.indexOf(p.id); return i >= 0 ? i : p.cat === 'balance' ? 50 + p.level : 30; };
// floor order: strength first, then backbends, hips, seated folds, then restful shapes
const ORDER = { core: 0, back: 1, hips: 2, floor: 3, seated: 4, rest: 5, stand: -1, balance: -1 };
const order = p => ORDER[p.cat] ?? 3;
