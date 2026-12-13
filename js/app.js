import { h, icon, fmt, mins, sheet, ask, toast, ring, confetti } from './ui.js';
import { figure, BASE } from './figure.js';
import { figure3d, webglOK, setLook, OUTFITS, SKINS } from './figure3d.js';
import { generate, FOCI } from './generate.js';
import { POSES, byId, CATS, LEVELS } from './poses.js';
import { FLOWS, BREATHS, PROGRAMS, FLOW_TAGS, PHASE, expand, totalSec } from './flows.js';
import { S, update, save, streak, bestStreak, week, totals, BADGES, minutesByDay, dayKey, exportData, importData, resetAll, checkBadges, setProgramLengths } from './store.js';
import { playFlow, playBreath, playMeditate } from './play.js';
import { hasHebrewVoice, hebrewVoices, refreshVoice, say, unlock, AMBIENT } from './audio.js';
import { nk } from './nikud.js';
import { GIFT, APP_NAME } from './config.js';
import { GUIDED } from './guided.js';
import { LESSONS } from './learn.js';
import { AREAS, areasOf, hits } from './muscles.js';
import { bodyMap } from './bodymap.js';
import { RANKS, rankInfo } from './levels.js';

const app = document.getElementById('app');
const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const PHRASES = [
  'גוף רגוע, לב רגוע.', 'מספיקות עשר דקות כדי לחזור לעצמך.', 'גם צעד קטן הוא התקדמות.', 'היום תקשיבי לגוף. הוא יודע.',
  'שאיפה של כוח, נשיפה של שחרור.', 'לא צריך להיות מושלמת, רק נוכחת.', 'תרגול הוא זמן שאת נותנת לעצמך.', 'לאט זה גם קצב.',
  'תמיד אפשר לחזור למזרן.', 'תני לנשימה להוביל.', 'אפשר להתחיל מאיפה שאת נמצאת היום.', 'רכות היא גם כוח.',
  'מה שעשית אתמול לא קובע מה תעשי היום.', 'מותר לנוח. מנוחה היא חלק מהתרגול.', 'כתפיים למטה, לב למעלה.'
];
const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
const go2 = go;
setProgramLengths(Object.fromEntries(PROGRAMS.map(p => [p.id, p.days.length])));
const use3d = () => S().settings.fig3d && webglOK();
const syncLook = () => { const st = S().settings; setLook({ outfit: st.outfit, skin: st.skin, particles: st.particles }); };
syncLook();
/** Swatches for outfit and skin tone; changes apply live to every 3D figure on screen. */
function lookPicker() {
  const outRow = h('div', { class: 'swatches' }), skinRow = h('div', { class: 'swatches skins' });
  const paint = () => {
    const st = S().settings;
    outRow.replaceChildren(...Object.entries(OUTFITS).map(([k, o]) => h('button', { class: 'swatch' + (st.outfit === k ? ' on' : ''), 'aria-label': o.name,
      style: { background: o.rainbow ? 'conic-gradient(#e84a5f, #ff8c42, #ffd23f, #3bceac, #3a86ff, #6a4c93, #c77dff, #e84a5f)' : o.classic ? 'linear-gradient(135deg, var(--fig), var(--pri-soft))' : `linear-gradient(135deg, ${o.top} 0 50%, ${o.bottom} 50% 100%)` },
      onclick: () => { update(x => x.settings.outfit = k); syncLook(); paint(); } }, h('span', {}, o.name))));
    skinRow.replaceChildren(...SKINS.map((c, i) => h('button', { class: 'swatch skin' + (st.skin === i ? ' on' : ''), 'aria-label': 'גוון עור ' + (i + 1), style: { background: c },
      onclick: () => { update(x => x.settings.skin = i); syncLook(); paint(); } })));
  };
  paint();
  return h('div', { class: 'look-picker' }, h('div', { class: 'label' }, 'בגדים'), outRow, h('div', { class: 'label' }, 'גוון עור'), skinRow);
}
function lookSheet() {
  const prev = figure3d(byId.tree.pose, { cls: 'fig-look' });
  const seq = ['tree', 'w2', 'downdog', 'dancer', 'child', 'upsalute']; let i = 0;
  const loop = setInterval(() => prev.morph(byId[seq[++i % seq.length]].pose, 1300), 2600);
  let close;
  close = sheet(h('div', { class: 'col gap' }, h('div', { class: 'row between' }, h('h3', {}, 'הדמות שלי'), h('button', { class: 'btn soft', onclick: () => close() }, 'סיום')), prev.el, lookPicker()),
    { onClose: () => { clearInterval(loop); setTimeout(() => prev.dispose(), 300); } });
}
const lookBtn = () => use3d() ? h('button', { class: 'chip mode3d', 'aria-label': 'צבעי הדמות', onclick: lookSheet }, 'צבעים') : null;
/** The large figure: 3D when enabled and supported, otherwise the 2D drawing. */
const bigFig = (pose, opts = {}) => use3d() ? figure3d(pose, { ...opts, cls: (opts.cls || '') + ' fig3d-big' }) : figure(pose, opts);
const view3dBtn = () => webglOK() ? h('button', { class: 'chip mode3d' + (use3d() ? ' on' : ''), 'aria-label': 'תצוגת תלת-ממד', onclick: () => { update(x => x.settings.fig3d = !x.settings.fig3d); render(); } }, use3d() ? '3D ✓' : '3D') : null;

// ---------------------------------------------------------------- theme
const PALETTES = [['sunrise', 'זריחה', 'linear-gradient(135deg, #cf5a3e 0 50%, #26314d 50%)'], ['dusk', 'דמדומים', 'linear-gradient(135deg, #5a4bb0 0 50%, #e0785a 50%)'],
  ['sea', 'ים', 'linear-gradient(135deg, #17736f 0 50%, #e58a55 50%)'], ['forest', 'יער', 'linear-gradient(135deg, #2f5d50 0 50%, #b9603f 50%)']];
function applyTheme() {
  const t = S().settings.theme;
  document.documentElement.dataset.palette = S().settings.palette || 'sunrise';
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#13151b' : '#fbf6f0');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ---------------------------------------------------------------- shell
const TABS = [['home', 'היום', 'home'], ['flows', 'תרגול', 'flows'], ['poses', 'ספרייה', 'book'], ['breathe', 'נשימה', 'breath'], ['progress', 'אני', 'user']];
const TAB_OF = { learn: 'poses' };
function shell(tab, ...content) {
  tab = TAB_OF[tab] || tab; document.body.dataset.tab = tab;
  const main = h('main', { class: 'page' }, content);
  const nav = h('nav', { class: 'tabbar' }, TABS.map(([id, label, ic]) =>
    h('a', { href: '#/' + id, class: 'tab' + (tab === id ? ' on' : ''), 'aria-label': label }, icon(ic), h('span', {}, label))));
  app.replaceChildren(main, nav);
  main.scrollTop = 0; window.scrollTo(0, 0);
}
const header = (title, back, extra) => h('header', { class: 'top' },
  back ? h('a', { class: 'iconbtn', href: back, 'aria-label': 'חזרה' }, icon('back')) : null,
  h('h1', {}, title), extra || h('span'));

function flowAll() { return [...FLOWS, ...S().custom.map(c => ({ ...c, icon: '✨', tone: 'lilac', sub: 'רצף שבנית', level: 1, custom: true }))]; }
function findFlow(id) {
  if (id === 'gen') { try { return JSON.parse(sessionStorage.getItem('genflow')); } catch { return null; } }
  if (id.startsWith('p-')) { const p = byId[id.slice(2)]; return p && { id, name: p.he, steps: [[p.id, p.hold]], tone: 'leaf', single: true }; }
  return flowAll().find(f => f.id === id);
}

// ---------------------------------------------------------------- welcome
function welcome() {
  const fig = bigFig({}, { cls: 'fig-hero' });
  const seq = ['upsalute', 'fold', 'halflift', 'downdog', 'cobra', 'child', 'w2', 'tree', 'mountain'];
  let i = 0; const loop = setInterval(() => fig.morph(byId[seq[i++ % seq.length]].pose, 1400), 2200);
  const name = h('input', { class: 'input', placeholder: 'איך לקרוא לך?', value: S().profile.name, maxlength: 20 });
  let goal = S().settings.goalMin;
  const goals = h('div', { class: 'chips center' }, [30, 60, 90, 150].map(g => h('button', { class: 'chip' + (g === goal ? ' on' : ''), onclick: e => {
    goal = g; goals.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on');
  } }, `${g} דק׳`)));
  let lvl = S().settings.level || 1;
  const lvlRow = h('div', { class: 'chips center' }, [[1, 'מתחילה'], [2, 'עם קצת ניסיון'], [3, 'מתרגלת ותיקה']].map(([v, l]) => h('button', { class: 'chip' + (v === lvl ? ' on' : ''), onclick: e => {
    lvl = v; lvlRow.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on');
  } }, l)));
  app.replaceChildren(h('div', { class: 'welcome' },
    h('div', { class: 'blob b1' }), h('div', { class: 'blob b2' }),
    h('div', { class: 'w-card' },
      h('div', { class: 'gift-tag' }, '🎁 ' + GIFT.title),
      fig.el,
      h('h1', { class: 'brand' }, APP_NAME),
      h('p', { class: 'lead' }, GIFT.note),
      h('p', { class: 'sign' }, GIFT.from),
      name,
      h('div', { class: 'label' }, 'כמה דקות בשבוע תרצי לתרגל?'), goals,
      h('div', { class: 'label' }, 'מה הניסיון שלך ביוגה?'), lvlRow,
      h('button', { class: 'btn primary wide', onclick: () => {
        unlock(); clearInterval(loop);
        update(s => { s.profile.name = name.value.trim(); s.profile.welcomed = true; s.settings.goalMin = goal; s.settings.level = lvl; });
        confetti(120); go('#/home');
      } }, 'בואי נתחיל'))));
  return () => clearInterval(loop);
}

// ---------------------------------------------------------------- home
/** The last ready routine or saved sequence she practised. */
function lastFlow() {
  const e = [...S().log].reverse().find(x => x.kind === 'flow' && x.ref && x.ref !== 'gen' && !x.ref.startsWith('p-'));
  return e ? flowAll().find(f => f.id === e.ref) || null : null;
}
function rankPill() {
  const r = rankInfo();
  return h('a', { class: 'rank-pill', href: '#/progress' }, h('span', { class: 'rp-ic' }, r.rank.ic), h('span', {}, `שלב ${r.n} · ${r.rank.name}`),
    h('i', { class: 'rp-bar' }, h('i', { style: { width: Math.round(r.frac * 100) + '%' } })));
}
function greet() { const hr = new Date().getHours(); return hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 17 ? 'צהריים טובים' : hr < 21 ? 'ערב טוב' : 'לילה טוב'; }
function suggested() {
  const hr = new Date().getHours(), done = new Set(S().log.filter(e => dayKey(e.ts) === dayKey()).map(e => e.ref));
  const pick = hr < 11 ? ['morning', 'sun', 'quick'] : hr >= 20 ? ['night', 'gentle'] : ['back', 'hips', 'strong', 'gentle', 'sun'];
  const rot = pick.slice(dayNum() % pick.length).concat(pick);
  return byFlow(rot.find(id => !done.has(id)) || rot[0]);
}
const byFlow = id => FLOWS.find(f => f.id === id);
/** A ready routine at her level that she hasn't done in the last week. */
function surprise() {
  const lv = S().settings.level || 1, recent = new Set(S().log.filter(e => Date.now() - e.ts < 7 * 864e5).map(e => e.ref));
  const pool = FLOWS.filter(f => (f.level || 1) <= lv && f.id !== 'prenatal' && !recent.has(f.id));
  const list = pool.length ? pool : FLOWS.filter(f => (f.level || 1) <= lv);
  return list[Math.floor(Math.random() * list.length)];
}
// "How do you feel right now?" -> a routine that fits
const FEELS = [['עייפה', () => new Date().getHours() < 12 ? 'wakeup' : 'gentle'], ['לחוצה', 'calm'], ['הגב תפוס', 'back'],
  ['צוואר וכתפיים', 'neckshoulders'], ['חסרת אנרגיה', 'energy'], ['לא נרדמת', 'night'], ['כואב הראש', 'headache'], ['רוצה להתחזק', 'strong']];
function feelCard() {
  return h('section', { class: 'card feel-card' }, h('b', {}, 'איך את מרגישה עכשיו?'),
    h('div', { class: 'chips' }, FEELS.map(([l, f]) => h('a', { class: 'chip', href: '#/flow/' + (typeof f === 'function' ? f() : f) }, l))));
}

function home() {
  const s = S(), w = week(), st = streak(), goal = s.settings.goalMin, frac = w.min / goal;
  const sug = suggested();
  const todayIdx = new Date().getDay();
  const pod = POSES.filter(p => !(s.settings.prenatal && p.preg))[dayNum() % POSES.filter(p => !(s.settings.prenatal && p.preg)).length];
  const podFig = figure(byId.mountain.pose, { cls: 'fig-sm' });
  let flip = false; const podLoop = setInterval(() => { flip = !flip; podFig.morph(flip ? pod.pose : byId.mountain.pose, 1500); }, 3000);
  setTimeout(() => podFig.morph(pod.pose, 1500), 400);
  const intent = h('input', { class: 'input ghost-input', placeholder: 'למשל: להיות סבלנית עם עצמי', value: s.intention.date === dayKey() ? s.intention.text : '', maxlength: 60,
    onchange: e => update(x => { x.intention = { date: dayKey(), text: e.target.value.trim() }; }) });

  const row = (href, ic, title, sub, onclick) => h('a', { class: 'row-link', href, onclick }, h('span', { class: 'rl-ic' }, icon(ic)),
    h('span', { class: 'grow' }, h('b', {}, title), h('small', {}, sub)), icon('back', 'flip rl-go'));
  const sig = signature(sug), sugN = expand(sug.steps).length;
  shell('home',
    h('header', { class: 'hello' },
      h('div', {}, h('div', { class: 'muted small' }, new Date().toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })),
        h('h1', {}, `${greet()}${s.profile.name ? ', ' + s.profile.name : ''}`)),
      h('a', { class: 'iconbtn', href: '#/settings', 'aria-label': 'הגדרות' }, icon('gear'))),
    h('p', { class: 'phrase' }, PHRASES[dayNum() % PHRASES.length]),

    h('a', { class: 'today-card', href: '#/flow/' + sug.id },
      h('div', { class: 'today-txt' }, h('small', {}, 'מומלץ להיום'), h('h2', {}, sug.name), h('p', {}, sug.sub),
        h('div', { class: 'today-meta' }, h('span', {}, mins(totalSec(sug.steps))), h('span', {}, `${sugN} תנוחות`), h('span', {}, LEVELS[sug.level] || ''))),
      h('div', { class: 'today-fig' }, figure(sig.pose, { cls: 'fig-today' }).el),
      h('span', { class: 'today-play', 'aria-hidden': 'true' }, icon('play'))),

    activeProgram() ? programNext(activeProgram()) : null,
    feelCard(),

    h('section', { class: 'card week-card' },
      h('div', { class: 'goal-ring' }, ring(frac, { size: 96, stroke: 9, cls: frac >= 1 ? 'done' : '' }),
        h('div', { class: 'ring-txt' }, h('b', {}, w.min), h('small', {}, `מתוך ${goal}`))),
      h('div', { class: 'goal-side' },
        h('div', { class: 'row between gap' }, h('b', {}, 'השבוע'), rankPill()),
        h('div', { class: 'weekdots' }, w.days.map((d, i) => h('div', { class: 'wd' + (d.min ? ' on' : '') + (i === todayIdx ? ' today' : '') + (i === 6 && s.settings.shabbat ? ' rest' : '') },
          h('i', {}, d.min ? '✓' : ''), h('span', {}, DAYS[i])))),
        h('div', { class: 'muted small' }, (st ? `${st} ${st === 1 ? 'יום' : 'ימים'} ברצף · ` : '') + (frac >= 1 ? 'היעד השבועי הושג' : `עוד ${Math.max(0, goal - w.min)} דק׳ ליעד`)))),

    h('h2', { class: 'sec' }, 'עוד דרכים לתרגל'),
    h('div', { class: 'rows card' },
      lastFlow() ? row('#/flow/' + lastFlow().id, 'play', `שוב: ${lastFlow().name}`, 'התרגול האחרון שלך') : null,
      row('#/make', 'spark', 'שיעור אישי', 'בחרי זמן ומיקוד, והשיעור מוכן'),
      row('#/body', 'target', 'לפי אזור בגוף', 'צוואר, גב, ירכיים ועוד'),
      row('#/breathe/coherent', 'breath', 'לנשום שלוש דקות', 'נשימה מאוזנת להרגעה'),
      row('#/meditate', 'moon', 'מדיטציה', 'טיימר שקט או מדיטציה מודרכת'),
      row('#/flows', 'spark', 'תרגול הפתעה', 'שיעור שלא עשית השבוע', e => { e.preventDefault(); go('#/flow/' + surprise().id); }),
      row('#/flow/quick', 'clock', 'חמש דקות לעצמי', 'הפסקה קצרה באמצע היום')),

    h('section', { class: 'card intention' }, h('div', { class: 'label' }, 'הכוונה שלי להיום'), intent),

    h('h2', { class: 'sec' }, 'תנוחת היום'),
    h('a', { class: 'card pod', href: '#/pose/' + pod.id }, podFig.el,
      h('div', {}, h('b', { class: 'pod-name' }, pod.he), h('div', { class: 'muted small' }, pod.sa), h('p', {}, pod.benefits[0]), h('span', { class: 'link' }, 'ללמוד את התנוחה ←'))),
  );
  return () => clearInterval(podLoop);
}

// ---------------------------------------------------------------- flows
const PLAIN = new Set(['mountain', 'easy', 'corpse', 'table', 'child', 'cat', 'cow', 'upsalute', 'fold', 'halflift', 'kneeschest', 'neck', 'vajra', 'staff', 'sidelying']);
/** The pose that best represents a routine: its first non-basic pose. */
const signature = f => byId[(f.steps.find(s => !PLAIN.has(s[0])) || f.steps[0])[0]];
const thumb = (f, cls = '') => h('div', { class: `flow-ic tone-${f.tone || 'leaf'} ${cls}` }, figure(signature(f).pose, { cls: 'fig-thumb' }).el);
function flowCard(f, big) {
  const sec = totalSec(f.steps), n = expand(f.steps).length;
  return h('a', { class: `card flow tone-${f.tone || 'leaf'}${big ? ' big' : ''}`, href: '#/flow/' + f.id },
    thumb(f),
    h('div', { class: 'flow-txt' }, h('b', {}, f.name), h('small', {}, f.sub || ''),
      h('div', { class: 'meta' }, h('span', {}, icon('clock'), mins(sec)), h('span', {}, `${n} תנוחות`), f.level ? h('span', { class: 'lv-pill lv' + f.level }, LEVELS[f.level]) : null)),
    big ? h('span', { class: 'play-dot' }, icon('play')) : null);
}
let flowTag = ''; const flowLv = { level: 0 };
function flows() {
  const custom = S().custom;
  const list = h('div', { class: 'list' });
  const paint = () => list.replaceChildren(...FLOWS.filter(f => !flowLv.level || f.level === flowLv.level).filter(f => !flowTag || f.tag === flowTag || (flowTag === 'short' && totalSec(f.steps) <= 660)).map(f => flowCard(f)));
  const chips = h('div', { class: 'chips scroll' }, [['', 'הכל'], ...Object.entries(FLOW_TAGS)].map(([k, v]) => h('button', { class: 'chip' + (flowTag === k ? ' on' : ''), 'data-k': k, onclick: () => {
    flowTag = k; chips.querySelectorAll('[data-k]').forEach(c => c.classList.toggle('on', c.dataset.k === k)); paint();
  } }, v)));
  paint();
  const favs = (S().favFlows || []).map(byFlow).filter(Boolean);
  shell('flows', header('תרגול', null, h('span', { class: 'count' }, FLOWS.length)),
    favs.length ? h('h2', { class: 'sec' }, 'המועדפים שלי') : null,
    favs.length ? h('div', { class: 'fav-flows' }, favs.map(f => h('a', { class: 'card fav-flow', href: '#/flow/' + f.id }, thumb(f), h('b', {}, f.name), h('small', {}, mins(totalSec(f.steps)))))) : null,
    h('h2', { class: 'sec' }, 'תוכניות'),
    h('div', { class: 'prog-row' }, PROGRAMS.map(programCard)),
    h('a', { class: 'card make-cta', href: '#/make' }, h('span', { class: 'make-dice' }, icon('spark')),
      h('div', { class: 'grow' }, h('b', {}, 'שיעור שנבנה בשבילך'), h('small', {}, '10 דקות עד שעה, לפי מה שהגוף צריך היום')), icon('back', 'flip')),
    h('h2', { class: 'sec' }, 'שיעורים'),
    chips, levelChips(flowLv, paint), list,
    h('h2', { class: 'sec' }, 'הרצפים שלי'),
    custom.length ? h('div', { class: 'list' }, flowAll().filter(f => f.custom).map(f => flowCard(f))) : h('p', { class: 'muted empty' }, 'עוד לא בנית רצף משלך. בחרי תנוחות וקבעי לכל אחת זמן.'),
    h('a', { class: 'btn soft wide', href: '#/builder' }, icon('plus'), 'בניית רצף חדש'));
}

const SCALES = [[.7, 'קצר'], [1, 'רגיל'], [1.4, 'ארוך']];
function flowDetail(id) {
  const f = findFlow(id); if (!f) return go('#/flows');
  const scale = +(sessionStorage.getItem('scale') || 1);
  const steps = expand(f.steps);
  const warn = S().settings.prenatal && steps.some(s => byId[s.id].preg);
  const isFav = () => (S().favFlows || []).includes(f.id);
  const favBtn = f.custom || f.gen ? null : h('button', { class: 'iconbtn' + (isFav() ? ' faved' : ''), 'aria-label': 'מועדף', onclick: () => {
    update(x => { x.favFlows = isFav() ? x.favFlows.filter(i => i !== f.id) : [...(x.favFlows || []), f.id]; }); favBtn.classList.toggle('faved', isFav()); toast(isFav() ? 'נשמר במועדפים' : 'הוסר מהמועדפים');
  } }, icon('heart'));
  shell('flows', header(f.name, '#/flows', f.custom ? h('a', { class: 'iconbtn', href: '#/builder/' + f.id, 'aria-label': 'עריכה' }, icon('edit')) : favBtn),
    h('section', { class: `card flow-hero tone-${f.tone || 'leaf'}` }, thumb(f, 'xl'), h('p', {}, f.sub),
      h('div', { class: 'meta' }, h('span', {}, icon('clock'), mins(totalSec(f.steps) * scale)), h('span', {}, `${steps.length} תנוחות`))),
    warn && h('div', { class: 'banner warn' }, 'במצב היריון: התנוחות המסומנות דורשות התאמה או החלפה. הקשיבי לגוף והתייעצי עם הרופאה או המדריכה.'),
    h('div', { class: 'label' }, 'אורך התרגול'),
    h('div', { class: 'chips' }, SCALES.map(([v, l]) => h('button', { class: 'chip' + (v === scale ? ' on' : ''), onclick: () => { sessionStorage.setItem('scale', v); render(); } }, l))),
    h('div', { class: 'label' }, 'צליל רקע'),
    (() => { const cur = localStorage.getItem('yoga-playamb') || 'none', row = h('div', { class: 'chips scroll' });
      row.append(...Object.entries(AMBIENT).map(([k, l]) => h('button', { class: 'chip' + (k === cur ? ' on' : ''), onclick: e => {
        localStorage.setItem('yoga-playamb', k); row.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on');
      } }, l))); return row; })(),
    h('button', { class: 'btn primary wide big-cta', onclick: () => { unlock(); go(`#/play/${f.id}`); } }, icon('play'), 'להתחיל'),
    h('div', { class: 'steps' }, steps.map((s, i) => {
      const p = byId[s.id];
      return h('a', { class: 'step' + (S().settings.prenatal && p.preg ? ' preg' : ''), href: '#/pose/' + p.id },
        h('span', { class: 'n' }, i + 1), figure(p.pose, { mirror: s.side === 'l', cls: 'fig-xs' }).el,
        h('div', { class: 'grow' }, h('b', {}, p.he), h('small', { class: 'muted' }, s.side ? (s.side === 'r' ? 'ימין' : 'שמאל') : p.sa)),
        h('span', { class: 'sec-t' }, fmt(Math.max(5, Math.round(s.sec * scale)))));
    })));
}

// ---------------------------------------------------------------- programmes
const progState = id => S().programs[id];
const progDoneCount = id => Object.keys(progState(id)?.done || {}).length;
function activeProgram() {
  const act = PROGRAMS.filter(p => progState(p.id) && progDoneCount(p.id) < p.days.length);
  return act.sort((a, b) => progState(b.id).start - progState(a.id).start)[0] || null;
}
function dayInfo(item) {
  const [k, v] = item.split(':');
  if (k === 'f') { const f = FLOWS.find(x => x.id === v); return { icon: f.icon, name: f.name, len: mins(totalSec(f.steps)), href: '#/flow/' + v }; }
  if (k === 'b') { const b = BREATHS.find(x => x.id === v); return { icon: b.icon, name: b.name, len: mins(b.pattern.reduce((a, p) => a + p[1], 0) * b.rounds), href: '#/breathe/' + v }; }
  return { icon: '🕯️', name: `מדיטציה ${v} דק׳`, len: `${v} דק׳`, href: '#/meditate', med: +v };
}
function startDay(pid, i) {
  const p = PROGRAMS.find(x => x.id === pid), d = dayInfo(p.days[i]);
  sessionStorage.setItem('progDay', `${pid}:${i}`);
  if (d.med) { const m = JSON.parse(localStorage.getItem('yoga-med') || '{"minutes":5,"interval":0,"sound":"ocean"}'); m.minutes = d.med; m.guided = ''; localStorage.setItem('yoga-med', JSON.stringify(m)); }
  go(d.href);
}
const nextDayIdx = p => { const done = progState(p.id)?.done || {}; const i = p.days.findIndex((_, k) => !done[k]); return i < 0 ? p.days.length : i; };
function programNext(p) {
  const i = nextDayIdx(p), d = dayInfo(p.days[i]), doneToday = Object.values(progState(p.id).done || {}).some(ts => dayKey(ts) === dayKey());
  return h('section', { class: `card prog-next tone-${p.tone}` },
    h('div', { class: 'row between' }, h('b', {}, p.name), h('a', { class: 'link', href: '#/program/' + p.id }, 'לתוכנית ←')),
    h('div', { class: 'prog-bar' }, h('i', { style: { width: (progDoneCount(p.id) / p.days.length * 100) + '%' } })),
    h('div', { class: 'row gap' }, h('div', { class: 'grow' }, h('small', { class: 'muted' }, doneToday ? 'היום כבר תרגלת. הבא בתור:' : `יום ${i + 1} מתוך ${p.days.length}`),
      h('div', {}, h('b', {}, d.icon + ' ' + d.name), h('span', { class: 'muted small' }, ' · ' + d.len))),
      h('button', { class: 'btn primary', onclick: () => startDay(p.id, i) }, icon('play'), 'יום ' + (i + 1))));
}
function programCard(p) {
  const n = progDoneCount(p.id), st = progState(p.id);
  return h('a', { class: `prog-card tone-${p.tone}`, href: '#/program/' + p.id },
    h('span', { class: 'prog-num' }, p.days.length, h('small', {}, 'ימים')), h('b', {}, p.name),
    st ? h('div', { class: 'prog-bar sm' }, h('i', { style: { width: (n / p.days.length * 100) + '%' } })) : h('span', { class: 'prog-new' }, 'להתחיל'));
}
function programDetail(id) {
  const p = PROGRAMS.find(x => x.id === id); if (!p) return go('#/flows');
  const st = progState(id), n = progDoneCount(id), next = nextDayIdx(p), fin = n >= p.days.length;
  shell('flows', header(p.name, '#/flows'),
    h('section', { class: `card flow-hero tone-${p.tone}` }, h('div', { class: 'prog-num xl' }, p.days.length, h('small', {}, 'ימים')), h('p', {}, p.sub),
      h('div', { class: 'meta' }, h('span', {}, `${p.days.length} ימים`), h('span', {}, `${n} הושלמו`))),
    fin ? h('div', { class: 'banner gold' }, '🎓 סיימת את התוכנית! אפשר להתחיל אותה שוב או לבחור תוכנית חדשה') : null,
    !fin && h('button', { class: 'btn primary wide big-cta', onclick: () => {
      if (!st) update(s => s.programs[id] = { start: Date.now(), done: {} });
      startDay(id, next);
    } }, icon('play'), st ? `להמשיך · יום ${next + 1}` : 'להתחיל את התוכנית'),
    h('p', { class: 'muted small center' }, 'יום אחד בכל פעם. אפשר לדלג או לחזור לכל יום, וההתקדמות נשמרת.'),
    h('div', { class: 'steps' }, p.days.map((it, i) => {
      const d = dayInfo(it), done = st?.done?.[i];
      return h('button', { class: 'step prog-day' + (done ? ' done' : '') + (i === next && !fin ? ' next' : ''), onclick: () => {
        if (!progState(id)) update(s => s.programs[id] = { start: Date.now(), done: {} });
        startDay(id, i);
      } }, h('span', { class: 'day-n' }, done ? '✓' : i + 1), 
        h('div', { class: 'grow' }, h('b', {}, d.name), h('small', { class: 'muted' }, d.len)), icon('play'));
    })),
    st && h('button', { class: 'btn ghost wide', onclick: async () => {
      if (await ask('להתחיל את התוכנית מחדש?', 'סימוני הימים שהשלמת יימחקו. יומן התרגול יישאר.', 'כן, מההתחלה')) { update(s => s.programs[id] = { start: Date.now(), done: {} }); render(); }
    } }, 'התחלה מחדש'));
}

// ---------------------------------------------------------------- generator
let genOpts = { minutes: 20, focus: 'full', level: 0, seed: Date.now() };
function makePage() {
  if (!genOpts.level) genOpts.level = S().settings.level || 1;
  const prev = h('div', { class: 'steps' }), sum = h('div', { class: 'muted center' });
  const build = () => generate({ ...genOpts, prenatal: S().settings.prenatal });
  let steps = build();
  const paint = () => {
    const ex = expand(steps);
    sum.textContent = `${ex.length} תנוחות · ${mins(totalSec(steps))}`;
    prev.replaceChildren(...ex.map((s, i) => { const p = byId[s.id];
      return h('a', { class: 'step', href: '#/pose/' + p.id }, h('span', { class: 'n' }, i + 1), figure(p.pose, { mirror: s.side === 'l', cls: 'fig-xs' }).el,
        h('div', { class: 'grow' }, h('b', {}, p.he), h('small', { class: 'muted' }, s.side ? (s.side === 'r' ? 'ימין' : 'שמאל') : p.sa)), h('span', { class: 'sec-t' }, fmt(s.sec))); }));
  };
  const row = (k, opts) => { const r = h('div', { class: 'chips' }); r.append(...opts.map(([v, l]) => h('button', { class: 'chip' + (genOpts[k] === v ? ' on' : ''), onclick: e => {
    genOpts[k] = v; r.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); steps = build(); paint();
  } }, l))); return r; };
  const flow = () => ({ id: 'gen', name: `${FOCI[genOpts.focus][1]} · ${genOpts.minutes} דק׳`, sub: 'שיעור שנבנה בשבילך', icon: '🎲', tone: 'lilac', steps, gen: true });
  shell('flows', header('שיעור שנבנה בשבילך', '#/flows'),
    h('div', { class: 'label' }, 'כמה זמן יש לך?'), row('minutes', [[10, '10 דק׳'], [20, '20 דק׳'], [30, '30 דק׳'], [45, '45 דק׳'], [60, 'שעה']]),
    h('div', { class: 'label' }, 'על מה נתמקד?'), h('div', { class: 'chips' }, row('focus', Object.entries(FOCI).map(([k, [, l]]) => [k, l]))),
    h('a', { class: 'chip preset body-link', href: '#/body' }, 'או לפי אזור בגוף ←'),
    h('div', { class: 'label' }, 'רמה'), row('level', [[1, LEVELS[1]], [2, LEVELS[2]], [3, LEVELS[3]]]),
    h('div', { class: 'row gap' },
      h('button', { class: 'btn soft grow', onclick: () => { genOpts.seed = Date.now(); steps = build(); paint(); toast('שיעור חדש'); } }, 'ערבוב'),
      h('button', { class: 'btn soft grow', onclick: () => {
        const f = { id: 'c' + Date.now().toString(36), name: flow().name, steps: structuredClone(steps) };
        update(s => s.custom.push(f)); checkBadges(FLOWS.map(x => x.id)); toast('נשמר ברצפים שלי ✓');
      } }, icon('plus'), 'שמירה')),
    h('button', { class: 'btn primary wide big-cta', onclick: () => { unlock(); sessionStorage.setItem('genflow', JSON.stringify(flow())); sessionStorage.setItem('scale', 1); go('#/play/gen'); } }, icon('play'), 'להתחיל'),
    sum, prev);
  paint();
}

// ---------------------------------------------------------------- body areas
const PRESETS = [['💻', 'אחרי יום מול המחשב', ['neck', 'shoulders', 'upper']], ['🌿', 'גב תחתון', ['lower', 'hams', 'hipflex']], ['🏃‍♀️', 'אחרי הליכה או ריצה', ['hams', 'quads', 'calves', 'hipflex']],
  ['🧍‍♀️', 'יציבה זקופה', ['upper', 'chest', 'core']], ['💪', 'ליבה חזקה', ['core', 'sides', 'glutes']], ['🦋', 'פתיחת אגן', ['hipflex', 'inner', 'glutes']]];
let bodyMin = 20;
function bodyPage() {
  let sel = JSON.parse(localStorage.getItem('yoga-areas') || '[]').filter(a => AREAS[a]);
  const st = S().settings, okPose = p => p.level <= (st.level || 1) && !(st.prenatal && p.preg);
  const grid = h('div', { class: 'pose-grid' }), cta = h('button', { class: 'btn primary wide big-cta' }), sum = h('h2', { class: 'sec' });
  const chips = h('div', { class: 'chips area-chips' });
  const presets = h('div', { class: 'chips scroll' });
  const set = list => { sel = list; localStorage.setItem('yoga-areas', JSON.stringify(sel)); map.set(sel); paint(); };
  const map = bodyMap({ selected: sel, onChange: list => { sel = list; localStorage.setItem('yoga-areas', JSON.stringify(sel)); paint(); } });
  const paint = () => {
    chips.replaceChildren(...Object.entries(AREAS).map(([k, a]) => h('button', { class: 'chip' + (sel.includes(k) ? ' on' : ''), onclick: () => set(sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k]) }, a.he)));
    presets.replaceChildren(...PRESETS.map(([ic, l, list]) => h('button', { class: 'chip preset' + (list.length === sel.length && list.every(x => sel.includes(x)) ? ' on' : ''), onclick: () => set(list) }, l)));
    const list = POSES.filter(p => okPose(p) && hits(p.id, sel)).sort((a, b) => hits(b.id, sel) - hits(a.id, sel) || a.level - b.level);
    sum.textContent = sel.length ? `${list.length} תנוחות לאזורים האלה` : 'תנוחות';
    grid.replaceChildren(...(sel.length ? list.slice(0, 24).map(p => h('a', { class: 'pose-card', href: '#/pose/' + p.id },
      figure(p.pose, { cls: 'fig-card' }).el, h('b', {}, p.he), h('small', { class: 'area-hit' }, areasOf(p.id).filter(a => sel.includes(a)).map(a => AREAS[a].he).join(' · '))))
      : [h('p', { class: 'muted empty' }, 'בחרי אזור במפה או ברשימה, והתנוחות המתאימות יופיעו כאן')]));
    cta.disabled = !sel.length;
    cta.replaceChildren(icon('play'), sel.length ? `שיעור של ${bodyMin} דק׳ לאזורים האלה` : 'בחרי אזור כדי להתחיל');
  };
  cta.onclick = () => {
    if (!sel.length) return;
    unlock();
    const steps = generate({ minutes: bodyMin, areas: sel, level: st.level || 1, prenatal: st.prenatal, seed: Date.now() });
    const name = sel.slice(0, 3).map(a => AREAS[a].he).join(', ') + (sel.length > 3 ? '…' : '');
    sessionStorage.setItem('genflow', JSON.stringify({ id: 'gen', name: `${name} · ${bodyMin} דק׳`, sub: 'שיעור לאזורים שבחרת', icon: '🎯', tone: 'rose', steps, gen: true }));
    sessionStorage.setItem('scale', 1); go('#/play/gen');
  };
  const mins10 = h('div', { class: 'chips center' }, [10, 20, 30, 45].map(m => h('button', { class: 'chip' + (m === bodyMin ? ' on' : ''), onclick: e => {
    bodyMin = m; mins10.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); paint();
  } }, m + ' דק׳')));
  shell('flows', header('איפה מרגישים?', '#/home', sel.length ? h('button', { class: 'chip', onclick: () => set([]) }, 'ניקוי') : null),
    h('p', { class: 'muted center small' }, 'געי באזורים שתרצי לחזק או לשחרר. אפשר לבחור כמה.'),
    h('section', { class: 'card body-card' }, map.el),
    presets, chips, mins10, cta, sum, grid);
  paint();
}

// ---------------------------------------------------------------- builder
function builder(id) {
  const existing = S().custom.find(c => c.id === id);
  const draft = existing ? structuredClone(existing) : { id: 'c' + Date.now().toString(36), name: '', steps: [] };
  const name = h('input', { class: 'input', placeholder: 'שם הרצף', value: draft.name, maxlength: 30, oninput: e => draft.name = e.target.value });
  const list = h('div', { class: 'steps edit' });
  const sumEl = h('div', { class: 'muted' });
  const paint = () => {
    sumEl.textContent = draft.steps.length ? `${expand(draft.steps).length} תנוחות · ${mins(totalSec(draft.steps))}` : 'הוסיפי תנוחות מהרשימה';
    list.replaceChildren(...draft.steps.map((st, i) => {
      const p = byId[st[0]];
      const secEl = h('span', { class: 'sec-t' }, fmt(st[1]));
      const adj = d => { st[1] = Math.max(5, Math.min(600, st[1] + d)); secEl.textContent = fmt(st[1]); sumEl.textContent = `${expand(draft.steps).length} תנוחות · ${mins(totalSec(draft.steps))}`; };
      return h('div', { class: 'step' }, figure(p.pose, { cls: 'fig-xs' }).el,
        h('div', { class: 'grow' }, h('b', {}, p.he), p.sided ? h('small', { class: 'muted' }, 'שני הצדדים') : null),
        h('div', { class: 'stepper' }, h('button', { onclick: () => adj(-5) }, '−'), secEl, h('button', { onclick: () => adj(5) }, '+')),
        h('div', { class: 'col' },
          h('button', { class: 'mini', disabled: i === 0, onclick: () => { [draft.steps[i - 1], draft.steps[i]] = [draft.steps[i], draft.steps[i - 1]]; paint(); } }, icon('up')),
          h('button', { class: 'mini', disabled: i === draft.steps.length - 1, onclick: () => { [draft.steps[i + 1], draft.steps[i]] = [draft.steps[i], draft.steps[i + 1]]; paint(); } }, icon('down'))),
        h('button', { class: 'mini danger', 'aria-label': 'הסרה', onclick: () => { draft.steps.splice(i, 1); paint(); } }, icon('trash')));
    }));
  };
  const pick = () => {
    let close;
    const grid = h('div', { class: 'pick-grid' }, POSES.map(p => h('button', { class: 'pick', onclick: () => { draft.steps.push([p.id, p.hold]); paint(); toast(`נוספה: ${p.he}`); } },
      figure(p.pose, { cls: 'fig-xs' }).el, h('span', {}, p.he))));
    close = sheet(h('div', {}, h('div', { class: 'row between' }, h('h3', {}, 'הוספת תנוחה'), h('button', { class: 'btn soft', onclick: () => close() }, 'סיום')), grid));
  };
  shell('flows', header(existing ? 'עריכת רצף' : 'רצף חדש', existing ? '#/flow/' + id : '#/flows'),
    name, sumEl, list,
    h('button', { class: 'btn soft wide', onclick: pick }, icon('plus'), 'הוספת תנוחה'),
    h('button', { class: 'btn primary wide', onclick: () => {
      if (!draft.steps.length) return toast('הוסיפי לפחות תנוחה אחת');
      draft.name = draft.name.trim() || 'הרצף שלי';
      update(s => { const i = s.custom.findIndex(c => c.id === draft.id); if (i >= 0) s.custom[i] = draft; else s.custom.push(draft); });
      checkBadges(FLOWS.map(f => f.id)); toast('נשמר ✓'); go('#/flow/' + draft.id);
    } }, 'שמירה'),
    existing && h('button', { class: 'btn ghost wide danger', onclick: async () => {
      if (await ask('למחוק את הרצף?', draft.name, 'מחיקה')) { update(s => s.custom = s.custom.filter(c => c.id !== id)); go('#/flows'); }
    } }, icon('trash'), 'מחיקה'));
  paint();
}

// ---------------------------------------------------------------- poses
const libSeg = on => h('nav', { class: 'seg' }, h('a', { href: '#/poses', class: on === 'poses' ? 'on' : '' }, 'תנוחות'), h('a', { href: '#/learn', class: on === 'learn' ? 'on' : '' }, 'לימוד ומשחק'));
let poseFilter = { q: '', cat: '', favs: false, level: 0 };
function poses() {
  const grid = h('div', { class: 'pose-grid' });
  const paint = () => {
    const q = poseFilter.q.trim().toLowerCase(), favs = S().favs;
    const list = POSES.filter(p => (!poseFilter.cat || p.cat === poseFilter.cat) && (!poseFilter.level || p.level === poseFilter.level) && (!poseFilter.favs || favs.includes(p.id)) &&
      (!q || [p.he, p.sa, p.en].some(x => x.toLowerCase().includes(q))));
    grid.replaceChildren(...(list.length ? list.map(p => h('a', { class: 'pose-card' + (S().settings.prenatal && p.preg ? ' preg' : ''), href: '#/pose/' + p.id },
      favs.includes(p.id) ? h('span', { class: 'fav-dot' }, icon('heart')) : null,
      h('span', { class: 'lv-dot lv' + p.level, title: LEVELS[p.level] }), figure(p.pose, { cls: 'fig-card' }).el, h('b', {}, p.he), h('small', {}, p.sa))) : [h('p', { class: 'muted empty' }, poseFilter.favs ? 'עוד אין מועדפות. סמני ❤ בדף של תנוחה.' : 'לא נמצאו תנוחות')]));
  };
  const chips = h('div', { class: 'chips scroll' },
    h('button', { class: 'chip' + (poseFilter.favs ? ' on' : ''), onclick: e => { poseFilter.favs = !poseFilter.favs; e.currentTarget.classList.toggle('on'); paint(); } }, '❤ מועדפות'),
    [['', 'הכל'], ...Object.entries(CATS)].map(([k, v]) => h('button', { class: 'chip' + (poseFilter.cat === k ? ' on' : ''), 'data-k': k, onclick: e => {
      poseFilter.cat = k; chips.querySelectorAll('[data-k]').forEach(c => c.classList.toggle('on', c.dataset.k === k)); paint();
    } }, v)));
  shell('poses', header('ספרייה'), libSeg('poses'),
    h('label', { class: 'search' }, icon('search'), h('input', { placeholder: 'חיפוש בעברית, אנגלית או סנסקריט', value: poseFilter.q, oninput: e => { poseFilter.q = e.target.value; paint(); } })),
    chips, levelChips(poseFilter, paint), grid);
  paint();
}
/** Level filter chips; obj.level is 0 for all. */
function levelChips(obj, paint) {
  const row = h('div', { class: 'chips scroll lv-chips' }, [[0, 'כל הרמות'], [1, LEVELS[1]], [2, LEVELS[2]], [3, LEVELS[3]]].map(([v, l]) => h('button', { class: 'chip' + (obj.level === v ? ' on' : ''), onclick: e => {
    obj.level = v; row.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); e.currentTarget.classList.add('on'); paint();
  } }, l)));
  return row;
}
const FOCUS_HE = { back: 'גב', hips: 'ירכיים', legs: 'רגליים', core: 'ליבה', shoulders: 'כתפיים', chest: 'חזה', balance: 'איזון', calm: 'רוגע', energy: 'אנרגיה', flex: 'גמישות' };
function poseDetail(id) {
  const p = byId[id]; if (!p) return go('#/poses');
  const fig = bigFig(byId.mountain.pose, { cls: 'fig-detail' });
  let on = true; const loop = setInterval(() => { on = !on; fig.morph(on ? p.pose : (p.cat === 'rest' || p.cat === 'floor' || p.cat === 'seated' || p.cat === 'back' || p.cat === 'hips' ? byId.easy.pose : byId.mountain.pose), 1600); }, 3600);
  setTimeout(() => fig.morph(p.pose, 1600), 300);
  const fav = () => S().favs.includes(id);
  const favBtn = h('button', { class: 'iconbtn' + (fav() ? ' faved' : ''), 'aria-label': 'מועדפת', onclick: () => {
    update(s => s.favs = fav() ? s.favs.filter(x => x !== id) : [...s.favs, id]); favBtn.classList.toggle('faved', fav()); toast(fav() ? 'נוספה למועדפות ❤' : 'הוסרה מהמועדפות');
  } }, icon('heart'));
  const done = totals().poseSet.has(id);
  shell('poses', header(p.he, '#/poses', favBtn),
    h('section', { class: 'card pose-hero' }, h('div', { class: 'hero-tools' }, view3dBtn(), lookBtn()), fig.el,
      h('div', { class: 'tags' }, h('span', { class: 'tag' }, CATS[p.cat]), h('span', { class: 'tag' }, LEVELS[p.level]), p.sided && h('span', { class: 'tag' }, 'שני הצדדים'), done && h('span', { class: 'tag ok' }, '✓ תרגלת')),
      h('div', { class: 'names' }, h('b', {}, p.sa), ' · ', p.en),
      p.focus?.length ? h('div', { class: 'focus-tags' }, p.focus.map(t => h('span', {}, '#' + (FOCUS_HE[t] || t)))) : null),
    S().settings.prenatal && p.preg && h('div', { class: 'banner warn' }, 'בהיריון: עדיף לוותר על התנוחה הזאת או להתאים אותה. התייעצי עם הרופאה או עם מדריכה ליוגה בהיריון.'),
    h('button', { class: 'btn primary wide', onclick: () => go('#/play/p-' + id) }, icon('play'), `לתרגל עכשיו · ${fmt(p.hold)}${p.sided ? ' לכל צד' : ''}`),
    HOLDS.includes(id) ? h('a', { class: 'btn ghost wide hold-link', href: '#/hold/' + id }, icon('clock'), 'אתגר החזקה' + ((S().holds || {})[id] ? ` · השיא שלך ${fmt(S().holds[id])}` : '')) : null,
    h('h2', { class: 'sec' }, 'איך עושים'),
    h('ol', { class: 'howto' }, p.steps.map(s => h('li', {}, s))),
    h('h2', { class: 'sec' }, 'למה זה טוב'),
    h('ul', { class: 'benefits' }, p.benefits.map(s => h('li', {}, s))),
    areasOf(id).length ? h('section', { class: 'card works' }, h('b', {}, 'איפה מרגישים את זה'),
      h('div', { class: 'works-row' }, bodyMap({ selected: areasOf(id), readOnly: true, compact: true }).el,
        h('div', { class: 'works-list' }, areasOf(id).map(a => h('a', { class: 'chip on', href: '#/body', onclick: () => localStorage.setItem('yoga-areas', JSON.stringify([a])) }, AREAS[a].he))))) : null,
    p.caution && h('div', { class: 'banner soft' }, p.caution),
    h('h2', { class: 'sec' }, 'מופיעה בשיעורים'),
    (() => { const fl = FLOWS.filter(f => f.steps.some(s => s[0] === id)); return fl.length ? h('div', { class: 'chips' }, fl.map(f => h('a', { class: 'chip', href: '#/flow/' + f.id }, f.name)))
      : h('p', { class: 'muted small' }, 'לא מופיעה באף שיעור מוכן. אפשר להוסיף אותה לרצף משלך.'); })(),
    (() => { const i = POSES.indexOf(p), prv = POSES[(i - 1 + POSES.length) % POSES.length], nxt = POSES[(i + 1) % POSES.length];
      return h('div', { class: 'pose-nav' }, h('a', { class: 'btn ghost grow', href: '#/pose/' + prv.id }, icon('back'), prv.he), h('a', { class: 'btn ghost grow', href: '#/pose/' + nxt.id }, nxt.he, icon('back', 'flip'))); })());
  return () => clearInterval(loop);
}

// ---------------------------------------------------------------- breathe & meditate
function breathe() {
  shell('breathe', header('נשימה ומדיטציה'),
    h('a', { class: 'card med-card', href: '#/meditate' }, h('div', { class: 'm-mini' }, h('i'), h('i')),
      h('div', {}, h('b', {}, 'מדיטציה בטיימר'), h('small', {}, 'שקט, צליל רקע ופעמון עדין'))),
    h('h2', { class: 'sec' }, 'מדיטציות מודרכות'),
    h('div', { class: 'list' }, Object.entries(GUIDED).map(([k, g]) => h('button', { class: 'card breath-card', onclick: () => {
      const m = JSON.parse(localStorage.getItem('yoga-med') || '{"minutes":5,"interval":0,"sound":"ocean"}'); m.guided = k; localStorage.setItem('yoga-med', JSON.stringify(m)); unlock(); go('#/medplay');
    } }, h('div', { class: 'flow-ic tone-night' }, icon('moon')), h('div', { class: 'grow' }, h('b', {}, g.name), h('small', {}, g.sub), h('div', { class: 'meta' }, h('span', {}, icon('clock'), g.minutes + ' דק׳')))))),
    hasHebrewVoice() ? null : h('p', { class: 'muted small' }, 'במכשיר הזה אין קול עברי, אז ההנחיות יופיעו ככתוביות על המסך.'),
    h('h2', { class: 'sec' }, 'תרגילי נשימה'),
    h('div', { class: 'list' }, BREATHS.map(b => {
      const cyc = b.pattern.reduce((a, p) => a + p[1], 0);
      return h('a', { class: 'card breath-card', href: '#/breathe/' + b.id }, h('div', { class: 'rhythm' }, b.pattern.map(p => h('i', { class: 'r-' + (/hold/.test(p[0]) ? 'hold' : /^out/.test(p[0]) || p[0] === 'hum' ? 'out' : 'in'), style: { flexGrow: p[1] } }))),
        h('div', { class: 'grow' }, h('b', {}, b.name), h('small', {}, b.sub),
          h('div', { class: 'meta' }, h('span', {}, b.pattern.map(p => p[1]).join('-')), h('span', {}, icon('clock'), mins(cyc * b.rounds)))));
    })),
    h('p', { class: 'muted small' }, 'אם יש סחרחורת, חזרי לנשימה רגילה. בהיריון, עדיף לוותר על עצירות נשימה ארוכות.'));
}
function breathSetup(id) {
  const b = BREATHS.find(x => x.id === id); if (!b) return go('#/breathe');
  const cyc = b.pattern.reduce((a, p) => a + p[1], 0);
  let rounds = b.rounds;
  const lbl = h('b', {}), dur = h('span', { class: 'muted' });
  const paint = () => { lbl.textContent = rounds; dur.textContent = mins(cyc * rounds); };
  shell('breathe', header(b.name, '#/breathe'),
    h('section', { class: 'card center breath-setup' }, h('p', {}, b.sub),
      h('div', { class: 'pattern' }, b.pattern.map(([k, s]) => h('div', { class: 'ph ph-' + (k.startsWith('in') ? 'in' : k === 'hold' ? 'hold' : 'out') }, h('b', {}, s), h('small', {}, PHASE[k]))))),
    b.note && h('div', { class: 'banner soft' }, b.note),
    h('div', { class: 'label center' }, 'מספר סבבים'),
    h('div', { class: 'stepper big' }, h('button', { onclick: () => { rounds = Math.max(2, rounds - 1); paint(); } }, '−'), lbl, h('button', { onclick: () => { rounds = Math.min(60, rounds + 1); paint(); } }, '+')),
    h('div', { class: 'center' }, dur),
    h('button', { class: 'btn primary wide big-cta', onclick: () => { unlock(); sessionStorage.setItem('rounds', rounds); go('#/breathplay/' + id); } }, icon('play'), 'להתחיל לנשום'));
  paint();
}
function meditate() {
  const m = JSON.parse(localStorage.getItem('yoga-med') || '{"minutes":5,"interval":0,"sound":"ocean"}');
  const set = (k, v, row) => { m[k] = v; localStorage.setItem('yoga-med', JSON.stringify(m)); row.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.v == v)); timerOpts.hidden = !!m.guided; };
  let timerOpts;
  const chipRow = (k, opts) => { const row = h('div', { class: 'chips center' }); row.append(...opts.map(([v, l]) => h('button', { class: 'chip' + (m[k] == v ? ' on' : ''), 'data-v': v, onclick: () => set(k, v, row) }, l))); return row; };
  timerOpts = h('div', { class: 'col gap' },
    h('div', { class: 'label center' }, 'משך'), chipRow('minutes', [[3, '3'], [5, '5'], [10, '10'], [15, '15'], [20, '20']].map(([v, l]) => [v, l + ' דק׳'])),
    h('div', { class: 'label center' }, 'פעמון ביניים'), chipRow('interval', [[0, 'בלי'], [1, 'כל דקה'], [5, 'כל 5 דק׳']]));
  timerOpts.hidden = !!m.guided;
  shell('breathe', header('מדיטציה', '#/breathe'),
    h('div', { class: 'm-orb small' }, h('i'), h('i'), h('i')),
    h('div', { class: 'label center' }, 'סוג'), chipRow('guided', [['', 'טיימר שקט'], ...Object.entries(GUIDED).map(([k, g]) => [k, `${g.name} · ${g.minutes} דק׳`])]),
    timerOpts,
    h('div', { class: 'label center' }, 'צליל רקע'), chipRow('sound', Object.entries(AMBIENT)),
    h('button', { class: 'btn primary wide big-cta', onclick: () => { unlock(); go('#/medplay'); } }, icon('play'), 'להתחיל'));
}

// ---------------------------------------------------------------- progress
function progress() {
  const t = totals(), st = streak(), best = bestStreak(), s = S();
  const w = week(), prev = week(-1);
  const maxDay = Math.max(20, ...w.days.map(d => d.min));
  const m = minutesByDay();
  // 18-week heatmap, columns = weeks (Sunday first)
  const start = new Date(); start.setHours(12); start.setDate(start.getDate() - start.getDay() - 7 * 17);
  const cols = [...Array(18)].map((_, c) => h('div', { class: 'hm-col' }, [...Array(7)].map((_, r) => {
    const d = new Date(start); d.setDate(start.getDate() + c * 7 + r); const v = m[dayKey(d)] || 0, fut = d > new Date();
    const lv = v === 0 ? 0 : v < 10 ? 1 : v < 20 ? 2 : v < 40 ? 3 : 4;
    return h('i', { class: `hm l${lv}${fut ? ' fut' : ''}`, title: `${d.toLocaleDateString('he-IL')} · ${Math.round(v)} דק׳` });
  })));
  const hist = [...s.log].reverse().slice(0, 30);
  shell('progress', header('ההתקדמות שלי', null, h('a', { class: 'iconbtn', href: '#/settings', 'aria-label': 'הגדרות' }, icon('gear'))),
    h('div', { class: 'tiles' },
      tile('', st, 'ימים ברצף'), tile('', best, 'הרצף הארוך ביותר'), tile('', t.min, 'דקות בסך הכל'), tile('', t.sessions, 'תרגולים')),
    rankCard(),
    monthCard(),
    moodCard(),
    topPoses(),
    holdsCard(),
    h('section', { class: 'card' },
      h('div', { class: 'row between' }, h('b', {}, 'השבוע'), h('span', { class: 'muted small' }, `${w.min} דק׳ · שבוע שעבר ${prev.min}`)),
      h('div', { class: 'bars' }, w.days.map((d, i) => h('div', { class: 'bar' + (i === new Date().getDay() ? ' today' : '') },
        h('div', { class: 'bar-v' }, d.min || ''), h('i', { style: { height: Math.max(4, d.min / maxDay * 100) + '%' } }), h('span', {}, DAYS[i]))))),
    h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, 'מפת תרגול'), h('span', { class: 'muted small' }, '18 שבועות אחרונים')),
      h('div', { class: 'heatmap' }, h('div', { class: 'hm-days' }, DAYS.map(d => h('span', {}, d))), h('div', { class: 'hm-grid' }, cols)),
      h('div', { class: 'hm-legend muted small' }, 'פחות', [0, 1, 2, 3, 4].map(l => h('i', { class: 'hm l' + l })), 'יותר')),
    h('h2', { class: 'sec' }, `תגים · ${Object.keys(s.badges).length}/${BADGES.length}`),
    h('div', { class: 'badges' }, BADGES.map(b => h('div', { class: 'badge' + (s.badges[b.id] ? ' got' : ''), title: b.desc },
      h('div', { class: 'b-ic' }, s.badges[b.id] ? b.icon : '🔒'), h('div', {}, h('b', {}, b.name), h('small', {}, b.desc))))),
    h('h2', { class: 'sec' }, 'יומן תרגול'),
    hist.length ? h('div', { class: 'history' }, hist.map(e => h('div', { class: 'hist' },
      h('div', { class: 'h-ic' }, e.mood != null ? ['😣', '😕', '😌', '😊', '🤩'][e.mood] : { flow: '🧘‍♀️', breath: '🌬️', meditate: '🕯️' }[e.kind]),
      h('div', { class: 'grow' }, h('b', {}, e.title), h('small', { class: 'muted' }, new Date(e.ts).toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) + ` · ${Math.max(1, Math.round(e.minutes))} דק׳`),
        e.note ? h('p', { class: 'h-note' }, e.note) : null),
      h('button', { class: 'mini', 'aria-label': 'מחיקה', onclick: async () => { if (await ask('למחוק את הרישום?', e.title, 'מחיקה')) { update(x => x.log = x.log.filter(y => y.id !== e.id)); render(); } } }, icon('trash')))))
      : h('div', { class: 'card empty center' }, h('p', {}, 'כאן יופיעו התרגולים שלך.'), h('a', { class: 'btn primary', href: '#/flows' }, 'לתרגול הראשון')));
}
// ---------------------------------------------------------------- hold challenge
const HOLDS = ['plank', 'forearmplank', 'sideplank', 'boat', 'chair', 'tree', 'w2', 'w3', 'downdog', 'squat', 'dolphin', 'crow', 'bridge', 'locust', 'goddess', 'eagle'];
function holdPage(id) {
  const p = byId[id]; if (!p || !HOLDS.includes(id)) return go('#/poses');
  const fig = bigFig(p.pose, { cls: 'fig-detail' });
  const best = () => (S().holds || {})[id] || 0;
  const num = h('div', { class: 'hold-num' }, '0:00'), bestEl = h('div', { class: 'muted' }), msg = h('p', { class: 'hold-msg' });
  let t0 = 0, run = false, raf = 0, nextBell = 15;
  const paintBest = () => bestEl.textContent = best() ? `השיא שלך: ${fmt(best())}` : 'עוד אין שיא. זה הזמן לקבוע אחד';
  const tick = () => { const s = (performance.now() - t0) / 1000; num.textContent = fmt(Math.floor(s));
    if (s >= nextBell) { nextBell += 15; navigator.vibrate?.(20); } raf = requestAnimationFrame(tick); };
  const btn = h('button', { class: 'btn primary wide big-btn', onclick: () => {
    if (!run) { unlock(); run = true; t0 = performance.now(); nextBell = 15; msg.textContent = 'נושמות לאט. עוצרות כשהיציבה מתחילה להישבר.'; btn.replaceChildren(icon('pause'), 'עצירה'); tick(); return; }
    run = false; cancelAnimationFrame(raf); const s = Math.floor((performance.now() - t0) / 1000);
    btn.replaceChildren(icon('play'), 'עוד ניסיון');
    if (s >= 5 && s > best()) { update(x => { x.holds = { ...(x.holds || {}), [id]: s }; }); msg.textContent = `שיא חדש: ${fmt(s)}!`; say('שיא חדש', nk('שיא חדש')); confetti(); }
    else msg.textContent = s < 5 ? 'קצר מדי כדי להיחשב. נסי שוב כשאת מוכנה.' : `${fmt(s)}. נשמי, נוחי, ואפשר לנסות שוב.`;
    paintBest();
  } }, icon('play'), 'התחלה');
  paintBest();
  shell('poses', header('אתגר החזקה', '#/pose/' + id),
    h('section', { class: 'card hold-card center' }, h('h2', {}, p.he), fig.el, num, bestEl, msg),
    btn,
    h('div', { class: 'banner soft' }, 'החזקה טובה היא החזקה עם נשימה וגב ארוך. ברגע שהצורה נשברת, עדיף לעצור ולנסות שוב אחרי מנוחה.'));
  return () => cancelAnimationFrame(raf);
}
function holdsCard() {
  const r = Object.entries(S().holds || {}).filter(([id]) => byId[id]);
  if (!r.length) return null;
  return h('section', { class: 'card' }, h('b', {}, 'השיאים שלי'),
    h('div', { class: 'rows' }, r.sort((a, b) => b[1] - a[1]).map(([id, s]) => h('a', { class: 'row-link', href: '#/hold/' + id },
      h('span', { class: 'grow' }, h('b', {}, byId[id].he)), h('b', { class: 'hold-rec' }, fmt(s))))));
}
const MONTH_GOAL = [0, 8, 12, 16];
function monthCard() {
  const now = new Date(), key = now.toISOString().slice(0, 7), lv = S().settings.level || 1, goal = MONTH_GOAL[lv] || 12;
  const days = new Set(S().log.filter(e => dayKey(e.ts).slice(0, 7) === dayKey().slice(0, 7)).map(e => dayKey(e.ts))).size;
  const left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  const name = now.toLocaleDateString('he-IL', { month: 'long' });
  return h('section', { class: 'card month-card' },
    h('div', { class: 'row between' }, h('b', {}, `האתגר של ${name}`), h('span', { class: 'muted small' }, days >= goal ? 'הושג!' : `עוד ${left} ימים בחודש`)),
    h('p', { class: 'muted small' }, `לתרגל ב-${goal} ימים שונים החודש`),
    h('div', { class: 'month-dots' }, [...Array(goal)].map((_, i) => h('i', { class: i < days ? 'on' : '' }))),
    h('div', { class: 'small' }, days >= goal ? `כל הכבוד, ${days} ימי תרגול החודש` : `${days} מתוך ${goal} ימים`));
}
function topPoses() {
  const c = {}; S().log.forEach(e => (e.poses || []).forEach(p => c[p] = (c[p] || 0) + 1));
  const top = Object.entries(c).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length < 3) return null;
  return h('section', { class: 'card top-poses' }, h('b', {}, 'התנוחות שלך'), h('p', { class: 'muted small' }, 'אלה שתרגלת הכי הרבה'),
    h('div', { class: 'tp-row' }, top.map(([id, n]) => h('a', { class: 'tp', href: '#/pose/' + id },
      figure(byId[id].pose, { cls: 'fig-thumb' }).el, h('b', {}, byId[id].he), h('small', { class: 'muted' }, `${n} פעמים`)))));
}
function moodCard() {
  const pts = S().log.filter(e => e.mood != null).slice(-14);
  if (pts.length < 2) return null;
  const W = 300, H = 80, x = i => 6 + i * (W - 12) / (pts.length - 1), y = m => H - 6 - m * (H - 12) / 4;
  const d = pts.map((e, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(e.mood).toFixed(1)}`).join(' ');
  const avg = pts.reduce((a, e) => a + e.mood, 0) / pts.length;
  const svg = h('div', { html: `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="mood-area" d="${d} L${x(pts.length - 1)} ${H} L${x(0)} ${H} Z"/><path class="mood-line" d="${d}"/>${pts.map((e, i) => `<circle class="mood-dot" cx="${x(i)}" cy="${y(e.mood)}" r="3.5"/>`).join('')}</svg>` });
  return h('section', { class: 'card mood-card' }, h('div', { class: 'row between' }, h('b', {}, 'איך הרגשת אחרי התרגול'), h('span', { class: 'muted small' }, `${pts.length} תרגולים אחרונים`)),
    svg.firstChild, h('div', { class: 'mood-scale' }, h('span', {}, 'מהישן לחדש ←'), h('span', {}, `בממוצע ${['😣', '😕', '😌', '😊', '🤩'][Math.round(avg)]}`)));
}
function rankCard() {
  const r = rankInfo();
  return h('section', { class: 'card rank-card' },
    h('div', { class: 'row gap' }, h('div', { class: 'rank-ic' }, r.rank.ic),
      h('div', { class: 'grow' }, h('small', { class: 'muted' }, `שלב ${r.n} מתוך ${RANKS.length}`), h('h3', {}, r.rank.name), h('div', { class: 'muted small' }, r.rank.line))),
    h('div', { class: 'prog-bar rank-bar' }, h('i', { style: { width: Math.round(r.frac * 100) + '%' } })),
    h('div', { class: 'row between small' }, h('span', {}, `${r.pts} נקודות`), h('span', { class: 'muted' }, r.next ? `עוד ${r.toNext} נקודות לשלב ${r.next.name}` : 'הגעת לפסגה ✨')),
    h('div', { class: 'rank-path' }, RANKS.map((x, i) => h('span', { class: 'rk' + (i < r.n ? ' got' : '') + (i === r.n - 1 ? ' now' : ''), title: x.name }, i < r.n ? x.ic : '·'))),
    h('small', { class: 'muted' }, 'נקודות: דקת תרגול 4 · תרגול 15 · תג 40 · פרק לימוד 20'));
}
const tile = (ic, v, l) => h('div', { class: 'tile' }, h('span', { class: 'tile-ic' }, ic), h('b', { class: 'countup', 'data-v': v }, '0'), h('small', {}, l));
function countUp() {
  document.querySelectorAll('.countup').forEach(el => {
    const v = +el.dataset.v, t0 = performance.now(), d = 900;
    const f = n => { const x = Math.min(1, (n - t0) / d); el.textContent = Math.round(v * (1 - Math.pow(1 - x, 3))); if (x < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}

// ---------------------------------------------------------------- learn
function learn() {
  const done = S().learned || {}, n = Object.keys(done).length;
  shell('learn', header('ספרייה'), libSeg('learn'),
    h('a', { class: 'card quiz-cta', href: '#/quiz' }, h('span', { class: 'quiz-ic' }, figure(byId.tree.pose, { cls: 'fig-thumb' }).el),
      h('div', { class: 'grow' }, h('b', {}, 'משחק: איזו תנוחה זאת?'), h('small', {}, S().quizBest ? `השיא שלך: ${S().quizBest}/10` : '10 סבבים, 4 אפשרויות. כמה תזהי?')), icon('back', 'flip')),
    h('h2', { class: 'sec' }, 'פרקים קצרים'),
    h('div', { class: 'list' }, LESSONS.map((l, i) => h('a', { class: 'card lesson-card' + (done[l.id] ? ' done' : ''), href: '#/lesson/' + l.id },
      h('div', { class: 'lesson-ic' }, String(i + 1).padStart(2, '0'), done[l.id] ? h('i', {}, '✓') : null),
      h('div', { class: 'grow' }, h('small', { class: 'muted' }, `פרק ${i + 1} · ${l.minutes} דק׳ קריאה`), h('b', {}, l.title), h('small', {}, l.sub))))));
}
function lesson(id) {
  const i = LESSONS.findIndex(x => x.id === id), l = LESSONS[i]; if (!l) return go('#/learn');
  const block = ([k, v]) => {
    if (k === 'h') return h('h2', { class: 'sec' }, v);
    if (k === 'p') return h('p', { class: 'lesson-p' }, v);
    if (k === 'li') return h('ul', { class: 'benefits' }, v.map(x => h('li', {}, x)));
    if (k === 'tip') return h('div', { class: 'banner soft' }, v);
    if (k === 'pose') { const p = byId[v]; return p && h('a', { class: 'step', href: '#/pose/' + v }, figure(p.pose, { cls: 'fig-xs' }).el, h('div', { class: 'grow' }, h('b', {}, p.he), h('small', { class: 'muted' }, p.sa)), icon('back', 'flip')); }
    if (k === 'flow') { const f = FLOWS.find(x => x.id === v); return f && flowCard(f); }
    if (k === 'breath') { const b = BREATHS.find(x => x.id === v); return b && h('a', { class: 'card breath-card', href: '#/breathe/' + v }, h('div', { class: 'rhythm' }, b.pattern.map(p => h('i', { class: 'r-' + (/hold/.test(p[0]) ? 'hold' : /^out/.test(p[0]) || p[0] === 'hum' ? 'out' : 'in'), style: { flexGrow: p[1] } }))), h('div', { class: 'grow' }, h('b', {}, b.name), h('small', {}, b.sub))); }
    return null;
  };
  let right = 0, answered = 0;
  const result = h('div');
  const quiz = l.quiz.map((q, qi) => {
    const opts = h('div', { class: 'q-opts' });
    opts.append(...q.a.map((a, ai) => h('button', { class: 'q-opt', onclick: e => {
      if (opts.dataset.done) return; opts.dataset.done = 1; answered++;
      const ok = ai === q.ok; if (ok) right++;
      e.currentTarget.classList.add(ok ? 'right' : 'wrong'); opts.children[q.ok].classList.add('right');
      if (answered === l.quiz.length) {
        const all = right === l.quiz.length;
        if (all && !(S().learned || {})[l.id]) { update(x => { x.learned = x.learned || {}; x.learned[l.id] = Date.now(); }); const fresh = checkBadges(FLOWS.map(f => f.id)); confetti(110); if (fresh.length) toast('קיבלת תג חדש: ' + fresh[0].name); }
        result.replaceChildren(h('div', { class: 'banner ' + (all ? 'gold' : 'soft') }, all ? '🎉 כל התשובות נכונות. הפרק סומן כהושלם' : `${right} מתוך ${l.quiz.length}. אפשר לקרוא שוב ולנסות מחדש`),
          !all && h('button', { class: 'btn soft wide', onclick: () => render() }, 'לנסות שוב'));
      }
    } }, a)));
    return h('div', { class: 'card q' }, h('b', {}, `${qi + 1}. ${q.q}`), opts);
  });
  const next = LESSONS[i + 1];
  shell('learn', header(l.title, '#/learn'),
    h('section', { class: 'card lesson-hero' }, h('div', { class: 'lesson-ic xl' }, String(LESSONS.indexOf(l) + 1).padStart(2, '0')), h('p', {}, l.sub), h('div', { class: 'meta' }, h('span', {}, icon('clock'), `${l.minutes} דק׳ קריאה`))),
    h('article', { class: 'lesson' }, l.body.map(block)),
    h('h2', { class: 'sec' }, '🧩 בדיקה קטנה'), ...quiz, result,
    next ? h('a', { class: 'btn ghost wide', href: '#/lesson/' + next.id }, 'לפרק הבא: ' + next.title, icon('back', 'flip')) : h('a', { class: 'btn ghost wide', href: '#/learn' }, 'לכל הפרקים'));
}
// Pose quiz: a figure, four names, ten rounds.
function quizGame() {
  const pool = POSES.filter(p => p.level <= 2), pickN = (arr, n) => [...arr].sort(() => Math.random() - .5).slice(0, n);
  // distractors must look clearly different, otherwise e.g. easy pose and half lotus are a coin toss
  const KEYS = ['t', 'h', 'ua1', 'fa1', 'ua2', 'fa2', 'th1', 'sh1', 'th2', 'sh2'];
  const far = (a, b) => KEYS.reduce((d, k) => d + Math.abs((a.pose[k] ?? BASE[k]) - (b.pose[k] ?? BASE[k])), 0) > 220;
  const rounds = pickN(pool, 10); let r = 0, score = 0, streakQ = 0;
  const fig = bigFig(rounds[0].pose, { cls: 'fig-quiz' });
  const head = h('div', { class: 'row between quiz-head' }), opts = h('div', { class: 'q-opts grid' }), fb = h('div', { class: 'quiz-fb' });
  const round = () => {
    const p = rounds[r], others = pool.filter(x => x.id !== p.id && far(x, p));
    const choices = pickN([p, ...pickN(others.filter(x => x.cat === p.cat), 2), ...pickN(others.filter(x => x.cat !== p.cat), 3)].filter((x, i, a) => a.indexOf(x) === i), 4);
    if (!choices.includes(p)) choices[0] = p;
    const shuffled = pickN(choices, 4);
    head.replaceChildren(h('b', {}, `סבב ${r + 1}/10`), h('span', { class: 'muted' }, `⭐ ${score}` + (streakQ > 1 ? ` · 🔥 ${streakQ}` : '')));
    fig.morph(p.pose, 900); fb.textContent = '';
    opts.replaceChildren(...shuffled.map(c => h('button', { class: 'q-opt', onclick: e => {
      if (opts.dataset.done) return; opts.dataset.done = 1;
      const ok = c === p; if (ok) { score++; streakQ++; } else streakQ = 0;
      e.currentTarget.classList.add(ok ? 'right' : 'wrong'); [...opts.children].find(b => b.textContent === p.he).classList.add('right');
      fb.textContent = ok ? ['נכון! 🌟', 'יפה מאוד!', 'בדיוק!', 'מעולה!'][Math.floor(Math.random() * 4)] : `זו ${p.he} (${p.sa})`;
      head.lastChild.textContent = `⭐ ${score}` + (streakQ > 1 ? ` · 🔥 ${streakQ}` : '');
      setTimeout(() => { delete opts.dataset.done; r++; if (r < rounds.length) round(); else end(); }, ok ? 900 : 1900);
    } }, c.he)));
  };
  const end = () => {
    const best = score > (S().quizBest || 0);
    if (best) update(x => x.quizBest = score);
    const fresh = checkBadges(FLOWS.map(f => f.id));
    confetti(score >= 8 ? 160 : 70);
    app.querySelector('.quiz-body').replaceChildren(h('div', { class: 'card center quiz-end' }, h('div', { class: 'xl' }, score >= 9 ? '🏆' : score >= 7 ? '🌟' : score >= 4 ? '🌱' : '💪'),
      h('h2', {}, `${score} מתוך 10`), h('p', { class: 'muted' }, best ? 'שיא חדש!' : `השיא שלך: ${S().quizBest}`),
      fresh.length ? h('div', { class: 'banner gold' }, 'תג חדש: ' + fresh[0].icon + ' ' + fresh[0].name) : null,
      h('button', { class: 'btn primary wide', onclick: () => render() }, 'עוד משחק'), h('a', { class: 'btn ghost wide', href: '#/learn' }, 'חזרה')));
  };
  shell('learn', header('איזו תנוחה זאת?', '#/learn'), h('div', { class: 'quiz-body col gap' }, head, h('section', { class: 'card quiz-stage' }, fig.el), opts, fb));
  round();
}

// ---------------------------------------------------------------- settings
function settings() {
  const s = S().settings;
  const tog = (k, label, sub) => h('label', { class: 'setting' }, h('div', { class: 'grow' }, h('b', {}, label), sub && h('small', { class: 'muted' }, sub)),
    h('span', { class: 'switch' }, h('input', { type: 'checkbox', checked: s[k], onchange: e => { update(x => x.settings[k] = e.target.checked); if (k === 'prenatal' && e.target.checked) toast('התנוחות שדורשות התאמה יסומנו'); } }), h('i')));
  const range = (k, label, min, max, stepv, unit) => {
    const out = h('b', {}, s[k] + ' ' + unit);
    return h('div', { class: 'setting col' }, h('div', { class: 'row between' }, h('b', {}, label), out),
      h('input', { type: 'range', min, max, step: stepv, value: s[k], oninput: e => { out.textContent = e.target.value + ' ' + unit; }, onchange: e => update(x => x.settings[k] = +e.target.value) }));
  };
  const name = h('input', { class: 'input', value: S().profile.name, placeholder: 'השם שלך', onchange: e => update(x => x.profile.name = e.target.value.trim()) });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { importData(await f.text()); toast('הגיבוי שוחזר ✓'); render(); } catch { toast('הקובץ לא תקין'); }
  } });
  shell('home', header('הגדרות', '#/home'),
    h('div', { class: 'label' }, 'השם שלי'), name,
    h('h2', { class: 'sec' }, 'יעדים'),
    range('goalMin', 'דקות בשבוע', 15, 300, 15, 'דק׳'),
    h('h2', { class: 'sec' }, 'תרגול'),
    h('div', { class: 'setting col' }, h('b', {}, 'הרמה שלי'), h('small', { class: 'muted' }, 'קובעת אילו תנוחות ייכנסו לשיעורים שנבנים בשבילך'),
      h('div', { class: 'chips' }, [[1, LEVELS[1]], [2, LEVELS[2]], [3, LEVELS[3]]].map(([v, l]) => h('button', { class: 'chip' + ((s.level || 1) === v ? ' on' : ''), onclick: () => { update(x => x.settings.level = v); genOpts.level = v; render(); } }, l)))),
    tog('voice', 'הנחיה קולית', hasHebrewVoice() ? 'קריאת שם התנוחה וההנחיות בעברית' : 'לא נמצא קול עברי במכשיר הזה. הצלילים והרטט עדיין פועלים.'),
    hasHebrewVoice() ? voiceBox() : null,
    tog('sounds', 'צלילים', 'פעמון במעבר בין תנוחות'),
    tog('vibrate', 'רטט', 'באנדרואיד בלבד'),
    range('prep', 'זמן הכנה לפני התרגול', 0, 15, 1, 'שנ׳'),
    tog('shabbat', 'שבת לא שוברת רצף', 'יום שבת לא נספר כהפסקה ברצף'),
    tog('prenatal', 'מצב היריון', 'מסמן תנוחות שדורשות התאמה. לא תחליף להתייעצות עם הרופאה'),
    h('h2', { class: 'sec' }, 'מראה'),
    webglOK() ? tog('fig3d', 'דמות בתלת-ממד', 'אפשר לסובב אותה באצבע. כבי אם המכשיר איטי') : null,
    webglOK() ? h('section', { class: 'card' }, h('div', { class: 'row between' }, h('b', {}, 'הדמות שלי'), h('button', { class: 'btn soft', onclick: lookSheet }, 'תצוגה')), lookPicker()) : null,
    webglOK() ? tog('particles', 'נקודות אור', 'חלקיקים צבעוניים שמרחפים סביב הדמות ונושמים איתה') : null,
    h('div', { class: 'label' }, 'צבעי האפליקציה'),
    h('div', { class: 'accents' }, PALETTES.map(([v, l, c]) => h('button', { class: 'accent-sw' + ((s.palette || 'sunrise') === v ? ' on' : ''), style: { background: c }, 'aria-label': l,
      onclick: () => { update(x => x.settings.palette = v); applyTheme(); render(); } }, h('span', {}, l)))),
    h('div', { class: 'label' }, 'מצב תצוגה'),
    h('div', { class: 'chips' }, [['auto', 'אוטומטי'], ['light', 'בהיר'], ['dark', 'כהה']].map(([v, l]) => h('button', { class: 'chip' + (s.theme === v ? ' on' : ''), onclick: () => { update(x => x.settings.theme = v); applyTheme(); render(); } }, l))),
    h('h2', { class: 'sec' }, 'תזכורת'),
    h('p', { class: 'muted small' }, 'תזכורת קבועה ביומן, בימים א׳ עד ו׳.'),
    h('div', { class: 'row gap' }, h('input', { type: 'time', class: 'input', id: 'remt', value: '20:30' }), h('button', { class: 'btn soft', onclick: () => ics(document.getElementById('remt').value) }, icon('bell'), 'הוספה ליומן')),
    h('h2', { class: 'sec' }, 'גיבוי'),
    h('p', { class: 'muted small' }, 'כל הנתונים נשמרים רק בטלפון הזה. כדאי לשמור גיבוי מדי פעם.'),
    h('div', { class: 'row gap' },
      h('button', { class: 'btn soft grow', onclick: () => download(`yoga-backup-${dayKey()}.json`, exportData(), 'application/json') }, icon('download'), 'שמירת גיבוי'),
      h('button', { class: 'btn soft grow', onclick: () => file.click() }, icon('upload'), 'שחזור'), file),
    h('h2', { class: 'sec' }, 'על האפליקציה'),
    h('section', { class: 'card gift-card' }, h('div', { class: 'gift-tag' }, '🎁 ' + GIFT.title), h('p', {}, GIFT.note), h('p', { class: 'sign' }, GIFT.from)),
    h('p', { class: 'muted small' }, 'המידע באפליקציה הוא כללי ואינו ייעוץ רפואי. בכאב, סחרחורת או בהיריון - הקשיבי לגוף והתייעצי עם איש מקצוע.'),
    h('button', { class: 'btn ghost wide danger', onclick: async () => { if (await ask('למחוק את כל הנתונים?', 'כל ההיסטוריה, התגים והרצפים שלך יימחקו מהמכשיר.', 'מחיקת הכל')) { resetAll(); applyTheme(); go('#/home'); } } }, 'איפוס כל הנתונים'));
}
function voiceBox() {
  const st = S().settings, vs = hebrewVoices();
  const sample = () => { unlock(); const t = byId.mountain.cue, c = byId.tree.cue; say(`${byId.tree.he}. ${c}. ${t}`, `${nk(byId.tree.he)}. ${nk(c)}. ${nk(t)}`); };
  const sel = h('select', { class: 'input', onchange: e => { update(x => x.settings.voiceName = e.target.value); refreshVoice(); sample(); } },
    h('option', { value: '' }, 'אוטומטי (הקול הטוב ביותר)'), vs.map(v => h('option', { value: v.name, selected: st.voiceName === v.name }, v.name + (v.best ? ' ★' : ''))));
  const rate = h('b', {}, Math.round((st.voiceRate || .92) * 100) + '%');
  return h('div', { class: 'setting col voice-box' },
    h('div', { class: 'row between' }, h('b', {}, 'הקול'), h('button', { class: 'btn soft', onclick: sample }, '🔊 דוגמה')), sel,
    h('div', { class: 'row between' }, h('span', {}, 'מהירות דיבור'), rate),
    h('input', { type: 'range', min: .7, max: 1.15, step: .05, value: st.voiceRate || .92, oninput: e => rate.textContent = Math.round(e.target.value * 100) + '%', onchange: e => { update(x => x.settings.voiceRate = +e.target.value); sample(); } }),
    h('label', { class: 'row between' }, h('span', {}, 'הקראה עם ניקוד', h('small', { class: 'muted' }, ' · מדויק יותר ברוב הקולות')),
      h('span', { class: 'switch' }, h('input', { type: 'checkbox', checked: st.nikud !== false, onchange: e => { update(x => x.settings.nikud = e.target.checked); sample(); } }), h('i'))),
    vs.length > 1 ? null : h('small', { class: 'muted' }, 'במכשיר יש קול עברי אחד. בהגדרות הטלפון (המרת טקסט לדיבור) אפשר להוריד קולות נוספים.'));
}
function download(name, text, type) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove();
}
function ics(time) {
  const [hh, mm] = (time || '20:30').split(':'), d = new Date(); d.setHours(+hh, +mm, 0, 0);
  const p = n => String(n).padStart(2, '0');
  const dt = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
  const end = new Date(d.getTime() + 15 * 6e4), de = `${end.getFullYear()}${p(end.getMonth() + 1)}${p(end.getDate())}T${p(end.getHours())}${p(end.getMinutes())}00`;
  const url = location.href.split('#')[0];
  download('yoga-reminder.ics', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//yoga//he', 'BEGIN:VEVENT', `UID:yoga-${Date.now()}@local`, `DTSTAMP:${dt}`, `DTSTART:${dt}`, `DTEND:${de}`,
    'RRULE:FREQ=WEEKLY;BYDAY=SU,MO,TU,WE,TH,FR', `SUMMARY:🧘‍♀️ זמן ליוגה`, `DESCRIPTION:${url}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:זמן ליוגה', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'), 'text/calendar');
}

// ---------------------------------------------------------------- router
let cleanup = null;
function render() {
  if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
  const [, route = 'home', arg] = location.hash.split('/');
  if (!S().profile.welcomed && route !== 'welcome') { cleanup = welcome(); return; }
  document.body.classList.toggle('in-player', ['play', 'breathplay', 'medplay'].includes(route));
  let r;
  switch (route) {
    case 'flows': r = flows(); break;
    case 'flow': r = flowDetail(decodeURIComponent(arg || '')); break;
    case 'builder': r = builder(arg); break;
    case 'program': r = programDetail(arg); break;
    case 'make': r = makePage(); break;
    case 'body': r = bodyPage(); break;
    case 'learn': r = learn(); break;
    case 'lesson': r = lesson(arg); break;
    case 'quiz': r = quizGame(); break;
    case 'poses': r = poses(); break;
    case 'pose': r = poseDetail(arg); break;
    case 'hold': r = holdPage(arg); break;
    case 'breathe': r = arg ? breathSetup(arg) : breathe(); break;
    case 'meditate': r = meditate(); break;
    case 'progress': r = progress(); countUp(); break;
    case 'settings': r = settings(); break;
    case 'play': { const f = findFlow(decodeURIComponent(arg || '')); if (!f) return go('#/flows');
      r = playFlow(app, f, { scale: f.single ? 1 : +(sessionStorage.getItem('scale') || 1), go: go2, bigFig, view3d: () => { update(x => x.settings.fig3d = !x.settings.fig3d); } }); break; }
    case 'breathplay': { const b = BREATHS.find(x => x.id === arg); if (!b) return go('#/breathe');
      r = playBreath(app, b, { rounds: +(sessionStorage.getItem('rounds') || b.rounds), go: go2 }); break; }
    case 'medplay': { const m = JSON.parse(localStorage.getItem('yoga-med') || '{"minutes":5,"interval":0,"sound":"ocean"}'); r = playMeditate(app, { ...m, go: go2 }); break; }
    default: r = home();
  }
  cleanup = typeof r === 'function' ? r : null;
}
window.addEventListener('hashchange', render);
applyTheme();
render();
document.documentElement.classList.add('ready');

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
