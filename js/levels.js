// Growth levels: points from practice minutes, sessions, badges and lessons. Ten stages, from a sprout to a star.
import { S, totals } from './store.js';

export const RANKS = [
  { at: 0, ic: '🌱', name: 'נבט', line: 'כל דרך מתחילה בצעד אחד' },
  { at: 150, ic: '🌿', name: 'ניצן', line: 'משהו מתחיל לצמוח' },
  { at: 400, ic: '🍃', name: 'עלה', line: 'הגוף כבר מכיר את המזרן' },
  { at: 800, ic: '🌷', name: 'פרח', line: 'נפתחת, נושמת, פורחת' },
  { at: 1400, ic: '🪷', name: 'לוטוס', line: 'שקט שצומח מבפנים' },
  { at: 2200, ic: '🌳', name: 'עץ', line: 'שורשים עמוקים, ענפים רחבים' },
  { at: 3300, ic: '🌊', name: 'גל', line: 'תנועה שזורמת מעצמה' },
  { at: 4800, ic: '⛰️', name: 'הר', line: 'יציבה וחזקה' },
  { at: 6800, ic: '☀️', name: 'שמש', line: 'מאירה מבפנים' },
  { at: 9500, ic: '✨', name: 'כוכב', line: 'יוגית אמיתית' },
];
export function points() {
  const t = totals(), s = S();
  return Math.round(t.min * 4 + t.sessions * 15 + Object.keys(s.badges).length * 40 + Object.keys(s.learned || {}).length * 20);
}
/** { n (1-10), rank, next, pts, frac (progress to next), toNext } */
export function rankInfo(pts = points()) {
  let i = 0; while (i + 1 < RANKS.length && pts >= RANKS[i + 1].at) i++;
  const rank = RANKS[i], next = RANKS[i + 1] || null;
  return { n: i + 1, rank, next, pts, frac: next ? (pts - rank.at) / (next.at - rank.at) : 1, toNext: next ? next.at - pts : 0 };
}
// From these growth levels it may be time to try a harder practice level.
export const SUGGEST_LEVEL = { 4: 2, 7: 3 };
