// A tappable body map (front and back) for choosing which areas to work on. Also used read-only on the pose page.
import { AREAS } from './muscles.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const ell = (cx, cy, rx, ry, rot = 0) => ['ellipse', { cx, cy, rx, ry, ...(rot ? { transform: `rotate(${rot} ${cx} ${cy})` } : {}) }];
const pair = (cx, cy, rx, ry, rot = 0) => [ell(cx, cy, rx, ry, rot), ell(160 - cx, cy, rx, ry, -rot)];

// the neutral body both views share
const BASE = [
  ell(80, 30, 19, 22), ['rect', { x: 72, y: 46, width: 16, height: 20, rx: 6 }],
  ['path', { d: 'M54 66 Q80 58 106 66 Q120 71 117 92 L110 150 Q108 168 112 186 L48 186 Q52 168 50 150 L43 92 Q40 71 54 66 Z' }],
  ...pair(38, 106, 10, 31, 12), ...pair(30, 162, 8, 29, 8), ...pair(25, 199, 7, 10, 6),
  ['path', { d: 'M48 178 L112 178 Q118 204 104 216 L56 216 Q42 204 48 178 Z' }],
  ...pair(64, 248, 16, 42), ...pair(64, 290, 11, 9), ...pair(63, 324, 11, 33), ...pair(62, 358, 10, 6),
];
const FRONT = {
  neck: [['rect', { x: 73, y: 50, width: 14, height: 14, rx: 6 }]],
  shoulders: pair(52, 75, 13, 10, -15),
  chest: pair(68, 93, 13, 11),
  arms: [...pair(38, 108, 8, 26, 12), ...pair(30, 162, 6.5, 24, 8)],
  core: [['rect', { x: 69, y: 108, width: 22, height: 58, rx: 9 }]],
  sides: pair(56, 134, 6, 23, -6),
  hipflex: pair(62, 194, 11, 7, 35),
  quads: pair(62, 248, 11, 34),
  inner: pair(74.5, 236, 4.5, 25, -6),
  calves: pair(63, 322, 8, 27),
};
const BACK = {
  neck: [['rect', { x: 73, y: 50, width: 14, height: 14, rx: 6 }]],
  shoulders: pair(52, 75, 13, 10, -15),
  upper: [['path', { d: 'M62 70 L98 70 Q108 100 101 140 L59 140 Q52 100 62 70 Z' }]],
  lower: [['rect', { x: 62, y: 145, width: 36, height: 30, rx: 10 }]],
  arms: [...pair(38, 108, 8, 26, 12), ...pair(30, 162, 6.5, 24, 8)],
  glutes: pair(67, 198, 14, 15),
  hams: pair(64, 252, 12, 32),
  calves: pair(63, 318, 10, 28),
};

function view(regions, label) {
  const svg = s('svg', { viewBox: '0 0 160 370', class: 'bm-svg', role: 'img', 'aria-label': label });
  const base = s('g', { class: 'bm-base' }); BASE.forEach(([t, a]) => base.append(s(t, a))); svg.append(base);
  for (const [area, shapes] of Object.entries(regions)) {
    const g = s('g', { class: 'bm-area', 'data-area': area, tabindex: 0, role: 'button', 'aria-label': AREAS[area].he });
    shapes.forEach(([t, a]) => g.append(s(t, a)));
    svg.append(g);
  }
  return svg;
}

/**
 * bodyMap({ selected: string[], onChange(list), readOnly }) -> { el, set(list) }.
 * Tap an area in either view to toggle it; both views light up together.
 */
export function bodyMap({ selected = [], onChange, readOnly = false, compact = false } = {}) {
  let sel = new Set(selected);
  const tip = document.createElement('div'); tip.className = 'bm-tip';
  const wrap = document.createElement('div'); wrap.className = 'bodymap' + (readOnly ? ' ro' : '') + (compact ? ' compact' : '');
  const views = document.createElement('div'); views.className = 'bm-views';
  for (const [regions, label] of [[FRONT, 'מלפנים'], [BACK, 'מאחור']]) {
    const fig = document.createElement('figure'); fig.append(view(regions, label));
    const cap = document.createElement('figcaption'); cap.textContent = label; fig.append(cap); views.append(fig);
  }
  if (!readOnly) wrap.append(tip);
  wrap.append(views);
  const paint = () => {
    wrap.querySelectorAll('.bm-area').forEach(g => g.classList.toggle('on', sel.has(g.dataset.area)));
    tip.textContent = sel.size ? [...sel].map(a => AREAS[a].he).join(' · ') : 'געי באזור בגוף כדי לבחור אותו';
    tip.classList.toggle('empty', !sel.size);
  };
  if (!readOnly) {
    const toggle = a => { sel.has(a) ? sel.delete(a) : sel.add(a); paint(); onChange && onChange([...sel]); navigator.vibrate?.(8); };
    wrap.addEventListener('click', e => { const g = e.target.closest('.bm-area'); if (g) toggle(g.dataset.area); });
    wrap.addEventListener('keydown', e => { const g = e.target.closest('.bm-area'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(g.dataset.area); } });
  }
  paint();
  return { el: wrap, set(list) { sel = new Set(list); paint(); } };
}
