// Adaptive music: one vault bed, opened up with a filter and level as the fight changes.
// Files are short mono loops so the download stays small. Kenney covers the effects.

const SFX = ['hit1', 'hit2', 'hit3', 'crit', 'hurt', 'bash', 'cleave', 'coin', 'loot', 'quest', 'click', 'kill', 'heal', 'whoosh', 'level', 'portal', 'bell', 'amb_wind'];
const MUSIC = { menu: 'music_menu', hub: 'music_hub', vault: 'music_vault' };

let actx = null;
const bufs = {};
const music = {};
let master = null;
let musicGain = null;
let filter = null;
let wind = null;
let mood = '';
let wantVol = 0.34;

function ctx() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    master = actx.createGain();
    musicGain = actx.createGain();
    filter = actx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 18000;
    filter.connect(musicGain);
    musicGain.connect(master);
    master.connect(actx.destination);
  }
  return actx;
}

export function audioSettings(s) {
  const a = ctx();
  if (!a || !master) return;
  const v = s.mute ? 0 : Math.max(0, Math.min(1, s.volume ?? 0.8));
  master.gain.setTargetAtTime(v, a.currentTime, 0.05);
}

export function unlock() {
  const a = ctx();
  const resume = () => {
    const bed = mood === 'menu' ? 'menu' : mood === 'hub' ? 'hub' : 'vault';
    const t = music[bed];
    if (t && t.el.paused) t.el.play().catch(() => {});
  };
  if (a && a.state === 'suspended') a.resume().then(resume).catch(() => {});
  else resume();
}

export async function loadSfx() {
  const a = ctx();
  if (!a) return;
  await Promise.all(SFX.map(async (n) => {
    try {
      const r = await fetch(`audio/${n}.mp3`);
      const ab = await r.arrayBuffer();
      bufs[n] = await a.decodeAudioData(ab.slice(0));
    } catch (e) { /* synth fallback below */ }
  }));
}

function beep(freq, dur, type, vol) {
  const a = actx;
  if (!a || a.state !== 'running') return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(a.currentTime + dur);
}

export function sfx(name, vol = 0.45, rate = 1) {
  const a = actx;
  if (!a || a.state !== 'running') return;
  const b = bufs[name];
  if (!b) {
    if (name.startsWith('hit')) beep(170, 0.07, 'sawtooth', 0.04);
    return;
  }
  const src = a.createBufferSource();
  src.buffer = b;
  src.playbackRate.value = rate;
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(g); g.connect(master); src.start();
}

export const snd = {
  hit: () => sfx('hit' + (1 + Math.floor(Math.random() * 3)), 0.32, 0.94 + Math.random() * 0.12),
  crit: () => sfx('crit', 0.5),
  hurt: () => sfx('hurt', 0.4),
  bash: () => sfx('bash', 0.5),
  cleave: () => sfx('cleave', 0.48),
  whoosh: () => sfx('whoosh', 0.35),
  heal: () => sfx('heal', 0.4),
  coin: () => sfx('coin', 0.45),
  loot: () => sfx('loot', 0.5),
  quest: () => sfx('quest', 0.45),
  click: () => sfx('click', 0.3),
  kill: () => sfx('kill', 0.38),
  bell: (v = 0.45, r = 0.8) => sfx('bell', v, r),
  portal: () => sfx('portal', 0.5),
  level: () => sfx('level', 0.5),
};

function track(name) {
  if (music[name]) return music[name];
  const a = ctx();
  const el = new Audio(`audio/${MUSIC[name]}.mp3`);
  el.loop = true;
  el.preload = 'auto';
  const node = { el, gain: null };
  if (a) {
    try {
      const src = a.createMediaElementSource(el);
      node.gain = a.createGain();
      node.gain.gain.value = 0;
      src.connect(node.gain);
      node.gain.connect(filter);
    } catch (e) { node.gain = null; }
  }
  music[name] = node;
  return node;
}

// mood: menu, hub, explore, fight, boss, down
export function setMood(next) {
  if (mood === next && music[next === 'menu' ? 'menu' : next === 'hub' ? 'hub' : 'vault']) return;
  mood = next;
  const bed = next === 'menu' ? 'menu' : next === 'hub' ? 'hub' : 'vault';
  const a = ctx();
  for (const k of Object.keys(MUSIC)) {
    const t = music[k];
    if (!t) continue;
    const on = k === bed;
    if (t.gain && a) t.gain.gain.setTargetAtTime(on ? 1 : 0, a.currentTime, 0.4);
    if (on && t.el.paused) t.el.play().catch(() => {});
    if (!on) setTimeout(() => { if (moodBed() !== k) t.el.pause(); }, 1200);
  }
  applyMood();
  if (next !== 'menu') ensureWind(next === 'hub' || next === 'explore');
}

function moodBed() {
  return mood === 'menu' ? 'menu' : mood === 'hub' ? 'hub' : 'vault';
}

function applyMood() {
  const a = actx;
  if (!a || !filter || !musicGain) return;
  const table = {
    menu: { f: 14000, q: 0.2, v: 0.42, rate: 1 },
    hub: { f: 9000, q: 0.4, v: 0.30, rate: 1 },
    explore: { f: 1400, q: 0.7, v: 0.22, rate: 0.98 },
    fight: { f: 14000, q: 0.35, v: 0.40, rate: 1 },
    boss: { f: 16000, q: 0.25, v: 0.48, rate: 0.94 },
    down: { f: 600, q: 0.8, v: 0.12, rate: 0.9 },
  };
  const m = table[mood] || table.hub;
  filter.frequency.setTargetAtTime(m.f, a.currentTime, 0.35);
  filter.Q.setTargetAtTime(m.q, a.currentTime, 0.35);
  musicGain.gain.setTargetAtTime(m.v, a.currentTime, 0.4);
  const bed = music[moodBed()];
  if (bed) bed.el.playbackRate = m.rate;
}

function ensureWind(on) {
  const a = actx;
  if (!a || !bufs.amb_wind) return;
  if (on && !wind) {
    const src = a.createBufferSource();
    src.buffer = bufs.amb_wind;
    src.loop = true;
    const g = a.createGain();
    g.gain.value = 0.12;
    src.connect(g); g.connect(master); src.start();
    wind = src;
  } else if (!on && wind) {
    try { wind.stop(); } catch (e) { /* ignore */ }
    wind = null;
  }
}

export function preloadMusic() {
  track('menu');
  track('hub');
  track('vault');
}
