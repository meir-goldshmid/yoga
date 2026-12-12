// Sounds are synthesised with Web Audio, so nothing needs downloading and everything works offline.
import { S } from './store.js';

let ctx;
const ac = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
export const unlock = () => { try { ac(); } catch {} };

/** Singing-bowl style bell: a few inharmonic partials with long decay. */
export function bell(strength = 1, base = 432) {
  if (!S().settings.sounds) return;
  try {
    const c = ac(), now = c.currentTime, out = c.createGain();
    out.gain.value = 0.22 * strength; out.connect(c.destination);
    [[1, 1, 4.5], [2.71, .45, 3], [5.1, .2, 2], [0.5, .25, 5]].forEach(([r, g, d]) => {
      const o = c.createOscillator(), v = c.createGain();
      o.type = 'sine'; o.frequency.value = base * r;
      v.gain.setValueAtTime(0, now); v.gain.linearRampToValueAtTime(g, now + .01); v.gain.exponentialRampToValueAtTime(.0001, now + d);
      o.connect(v).connect(out); o.start(now); o.stop(now + d + .1);
    });
  } catch {}
}
export function tick() {
  if (!S().settings.sounds) return;
  try {
    const c = ac(), o = c.createOscillator(), g = c.createGain(), n = c.currentTime;
    o.frequency.value = 880; g.gain.setValueAtTime(.08, n); g.gain.exponentialRampToValueAtTime(.0001, n + .12);
    o.connect(g).connect(c.destination); o.start(n); o.stop(n + .15);
  } catch {}
}
/** A soft low drone to hum along with (bee breath). */
export function hum(sec = 6) {
  if (!S().settings.sounds) return;
  try {
    const c = ac(), n = c.currentTime, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator();
    o.frequency.value = 130.8; o2.frequency.value = 196.2; o.type = o2.type = 'triangle';
    g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.05, n + .6); g.gain.setValueAtTime(.05, n + sec - 1); g.gain.linearRampToValueAtTime(0, n + sec);
    o.connect(g); o2.connect(g); g.connect(c.destination); o.start(n); o2.start(n); o.stop(n + sec + .1); o2.stop(n + sec + .1);
  } catch {}
}
export function buzz(p = 30) { if (S().settings.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch {} }

// ---------- speech ----------
let heVoice = null, heVoices = [];
// Best first: neural/"natural" online voices (Edge, newer Android), then Google, then any Hebrew voice.
const voiceScore = v => (/natural|neural|online/i.test(v.name) ? 8 : 0) + (/google/i.test(v.name) ? 4 : 0) + (/hila|carmit|female/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
function pickVoice() {
  heVoices = speechSynthesis.getVoices().filter(v => /^(he|iw)/i.test(v.lang)).sort((a, b) => voiceScore(b) - voiceScore(a));
  const want = S().settings.voiceName;
  heVoice = (want && heVoices.find(v => v.name === want)) || heVoices[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener?.('voiceschanged', pickVoice); }
export const hasHebrewVoice = () => !!heVoice;
export const hebrewVoices = () => heVoices.map(v => ({ name: v.name, best: v === heVoices[0] }));
export const refreshVoice = pickVoice;
const NIKUD_RE = /[\u0591-\u05C7]/g;
/** Speaks text. `spoken` is an optional vocalized (nikud) version used instead of the plain text. */
export function say(text, spoken) {
  if (!S().settings.voice || !('speechSynthesis' in window) || !heVoice) return;
  let t = spoken || text;
  if (S().settings.nikud === false) t = t.replace(NIKUD_RE, '');
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.voice = heVoice; u.lang = heVoice.lang;
    u.rate = S().settings.voiceRate || .92; u.pitch = 1.03; speechSynthesis.speak(u);
  } catch {}
}
export const hush = () => { try { speechSynthesis.cancel(); } catch {} };

// ---------- ambient soundscapes ----------
let amb = null;
export const AMBIENT = { none: 'שקט', ocean: 'גלים', rain: 'גשם', forest: 'יער', fire: 'מדורה', bowls: 'קערות שירה', bowl: 'צליל עמוק' };
function noise(c) {
  const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0);
  let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } // brown-ish noise
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
}
export function ambient(kind) {
  stopAmbient(); if (kind === 'none' || !kind) return;
  try {
    const c = ac(), master = c.createGain(); master.gain.value = 0; master.connect(c.destination);
    master.gain.linearRampToValueAtTime(kind === 'bowl' ? .07 : kind === 'bowls' ? .5 : .35, c.currentTime + 3);
    const nodes = [], timers = [];
    if (kind === 'ocean' || kind === 'rain') {
      const n = noise(c), f = c.createBiquadFilter(); f.type = kind === 'rain' ? 'highpass' : 'lowpass'; f.frequency.value = kind === 'rain' ? 900 : 500;
      const g = c.createGain(); g.gain.value = kind === 'rain' ? .5 : .7; n.connect(f).connect(g).connect(master); n.start(); nodes.push(n);
      if (kind === 'ocean') { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .09; lg.gain.value = .55; lfo.connect(lg).connect(g.gain); lfo.start(); nodes.push(lfo); }
    } else if (kind === 'forest') {
      // soft wind bed + occasional synthesised bird calls
      const n = noise(c), f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .4;
      const g = c.createGain(); g.gain.value = .25; n.connect(f).connect(g).connect(master); n.start(); nodes.push(n);
      const bird = () => {
        const t = c.currentTime + .05, base = 2200 + Math.random() * 2200, notes = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < notes; i++) {
          const o = c.createOscillator(), v = c.createGain(), s0 = t + i * (.09 + Math.random() * .08);
          o.frequency.setValueAtTime(base, s0); o.frequency.exponentialRampToValueAtTime(base * (.7 + Math.random() * .7), s0 + .08);
          v.gain.setValueAtTime(0, s0); v.gain.linearRampToValueAtTime(.05, s0 + .01); v.gain.exponentialRampToValueAtTime(.0001, s0 + .09);
          o.connect(v).connect(master); o.start(s0); o.stop(s0 + .12);
        }
      };
      timers.push(setInterval(() => { if (Math.random() < .55) bird(); }, 1700));
    } else if (kind === 'fire') {
      // low rumble + random crackles
      const n = noise(c), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      const g = c.createGain(); g.gain.value = .8; n.connect(f).connect(g).connect(master); n.start(); nodes.push(n);
      const crack = () => {
        const t = c.currentTime + Math.random() * .2, b = c.createBuffer(1, c.sampleRate * .03, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
        const src = c.createBufferSource(), hp = c.createBiquadFilter(), v = c.createGain(); src.buffer = b; hp.type = 'highpass'; hp.frequency.value = 1500 + Math.random() * 2500;
        v.gain.value = .15 + Math.random() * .35; src.connect(hp).connect(v).connect(master); src.start(t);
      };
      timers.push(setInterval(() => { for (let i = Math.floor(Math.random() * 3); i > 0; i--) crack(); }, 260));
    } else if (kind === 'bowls') {
      // a singing bowl every few seconds, from a pentatonic set
      const notes = [196, 220, 261.6, 293.7, 329.6, 392];
      const strike = () => {
        const t = c.currentTime + .05, f0 = notes[Math.floor(Math.random() * notes.length)], v = c.createGain(); v.connect(master);
        [[1, .5, 7], [2.76, .18, 4], [5.4, .06, 2.5]].forEach(([r, gg, d]) => {
          const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f0 * r;
          e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(gg * .25, t + .02); e.gain.exponentialRampToValueAtTime(.0001, t + d);
          o.connect(e).connect(v); o.start(t); o.stop(t + d + .1);
        });
      };
      strike(); timers.push(setInterval(strike, 6500));
    } else {
      [110, 165, 220.5].forEach((fq, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = fq; g.gain.value = [.5, .25, .15][i]; o.connect(g).connect(master); o.start(); nodes.push(o); });
    }
    amb = { master, nodes, timers };
  } catch {}
}
export function stopAmbient() {
  if (!amb) return; const { master, nodes, timers = [] } = amb; amb = null; timers.forEach(clearInterval);
  try { const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 1.2); setTimeout(() => nodes.forEach(n => { try { n.stop(); } catch {} }), 1400); } catch {}
}

// ---------- screen wake lock ----------
let lock = null, wantLock = false;
export async function keepAwake(on) {
  wantLock = on;
  try {
    if (on && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch {}
}
document.addEventListener('visibilitychange', () => { if (wantLock && document.visibilityState === 'visible') keepAwake(true); });
