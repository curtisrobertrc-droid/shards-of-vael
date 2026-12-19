import * as THREE from 'three';
import { loadAssets } from './assets.js';
import { createPost } from './fx.js';
import { createCombat } from './combat.js';
import { buildHub, buildChamber, dropGroup, tickFireflies } from './world.js';
import { unlock, loadSfx, preloadMusic, setMood, audioSettings, snd } from './audio.js';
import { createBoard, readNick, writeNick, nicknameFromLists, isListedNickname, AVATARS } from './board.js';
import { readLaunch, shareChallenge } from './challenge.js';
import {
  GAME_TITLE, GAME_SUB, INTRO, HEROES, HERO_ORDER, SKILLS, GEAR, THEMES, BOSSES,
  SHARD_KEY, RARITY, LEVEL_CAP, levelCost, walletValue, spendShards, heroStats,
  londonDate, hashSeed, dailyVaultSeed, makeRooms, vaultScore, BARKS, SLOTS,
  statLine, salvageValue, sellStashItem, sellAshSpares, equipStashItem, slotCompare,
} from './data.js';
import * as Shop from './shop.js';
import * as Style from './styleui.js';
import { createCoach, readSeen, shouldShowCoach } from './coach.js';

const SAVE_KEY = 'vael_vault_v1';
const IS_TOUCH = (matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('touch');
const $ = (id) => document.getElementById(id);
const UP = new THREE.Vector3(0, 1, 0);

const renderer = new THREE.WebGLRenderer({ antialias: !IS_TOUCH, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.72;
$('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1f18);
scene.fog = new THREE.Fog(0x1b1f18, 22, 68);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.25, 180);
const post = createPost(renderer, scene, camera);

const hemi = new THREE.HemisphereLight(0xfff0d4, 0x6a5848, 1.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e4, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
const sc = sun.shadow.camera;
sc.near = 1; sc.far = 90; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24;
scene.add(sun); scene.add(sun.target);
const rim = new THREE.DirectionalLight(0xc5e4ff, 1.2);
rim.position.set(-14, 10, -8);
scene.add(rim);
const key = new THREE.PointLight(0xffc56a, 30, 18, 1.5);
scene.add(key);
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(78, 20, 12),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x7eb6e6) },
      horizon: { value: new THREE.Color(0xf0c48a) },
    },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vP; uniform vec3 top; uniform vec3 horizon; void main(){ float h = clamp(vP.y / 40.0 + 0.15, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, smoothstep(0.0, 1.0, h)), 1.0); }',
  }),
);
scene.add(sky);

const HUB_LOOK = { fog: 0x9ec4ea, fogNear: 48, fogFar: 130, hemi: 0xfff2d8, ground: 0x8a6a48, sun: 0xfff6df, sunI: 2.7, hemiI: 2.05, key: 0xffb060, keyI: 22, rim: 0xffe0b0, sky: true };
let save = loadSave() || freshSave();
let tier = 'high';
let lampCap = 6;
let camDist = IS_TOUCH ? 12.5 : 11.2;
let camSnap = false;
const look = new THREE.Vector3();
const keys = {};
const joy = { on: false, id: null, dx: 0, dy: 0 };
const board = createBoard();
let nick = readNick();
let G = null;
let combat = null;
let sim = null;
let hub = null;
let built = [];
let run = null;
let ending = null;
let cine = null;
let activeLamps = [];
let panel = null;
let shopScroll = 0;
let toastT = 0;
let introPage = 0;
let started = false;
let coach = null;
let coachReplay = false;
const vtmp = new THREE.Vector3();
const ray = new THREE.Raycaster();
const ground = new THREE.Plane(UP, 0);
const hit = new THREE.Vector3();
const focusRing = new THREE.Mesh(
  new THREE.RingGeometry(0.7, 0.92, 32),
  new THREE.MeshBasicMaterial({ color: 0xffb25a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
);
focusRing.rotation.x = -Math.PI / 2;
focusRing.visible = false;
scene.add(focusRing);

function freshSave() {
  const roster = {};
  for (const id of ['warden', 'edda', 'pip']) roster[id] = { lv: 1, gear: {} };
  return {
    v: 1,
    shards: { ash: 0, bright: 0, lantern: 0 },
    unlocked: { warden: true, edda: true, pip: true, caldus: false, marla: false, ness: false },
    roster,
    party: ['warden', 'edda', 'pip', null],
    leader: 'warden',
    stash: [],
    bestDaily: { date: '', score: 0 },
    bestEndless: 0,
    intro: false,
    settings: { quality: 'auto', volume: 0.85, mute: false },
  };
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && s.v === 1) return s;
  } catch (e) { /* ignore */ }
  return null;
}
function writeSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}
function detectTier() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  if (IS_TOUCH && (cores <= 4 || mem <= 3)) return 'low';
  if (IS_TOUCH || cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}
function effTier() {
  return save.settings.quality === 'auto' ? tier : save.settings.quality;
}
function applyTier(t) {
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio(t === 'low' ? Math.min(dpr, 1) : t === 'medium' ? Math.min(dpr, 1.25) : Math.min(dpr, 1.5));
  const sh = t !== 'low';
  renderer.shadowMap.enabled = sh;
  sun.castShadow = sh;
  const size = t === 'high' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  post.setTier(t);
  lampCap = t === 'low' ? 2 : t === 'medium' ? 4 : 7;
  if (sim) sim.lowFx = t === 'low';
  document.body.classList.remove('q-low', 'q-medium', 'q-high');
  document.body.classList.add('q-' + t);
  resize();
}
function resize() {
  const w = innerWidth;
  const h = innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  post.setSize(renderer.domElement.width, renderer.domElement.height);
}
addEventListener('resize', resize);

function lookAtTheme(L) {
  scene.background.setHex(L.fog);
  scene.fog.color.setHex(L.fog);
  scene.fog.near = L.fogNear;
  scene.fog.far = L.fogFar;
  hemi.color.setHex(L.hemi);
  hemi.groundColor.setHex(L.ground);
  hemi.intensity = L.hemiI || 1.8;
  sun.color.setHex(L.sun);
  sun.intensity = L.sunI;
  rim.color.setHex(L.rim || 0xc5e4ff);
  rim.intensity = effTier() === 'low' ? 0.55 : 1.35;
  key.color.setHex(L.key || 0xffc56a);
  key.intensity = effTier() === 'low' ? 10 : (L.keyI || 28);
  sky.visible = !!L.sky;
  renderer.setClearColor(L.fog, 1);
}
function tagLamps(list) {
  for (const l of list) if (l.userData.base == null) l.userData.base = l.intensity;
  activeLamps = list;
}
function updateLamps(origin) {
  const sorted = activeLamps.slice().sort((a, b) => a.position.distanceToSquared(origin) - b.position.distanceToSquared(origin));
  sorted.forEach((l, i) => {
    const flick = l.userData.base * (0.86 + Math.sin(performance.now() * 0.008 + i) * 0.14);
    l.intensity = i < lampCap ? flick : 0;
  });
}

function toast(main, sub = '') {
  $('toast').innerHTML = `${main}${sub ? `<div class="s">${sub}</div>` : ''}`;
  toastT = 2.8;
}
function fade(fn) {
  const f = $('fade');
  f.style.opacity = 1;
  setTimeout(() => { fn(); f.style.opacity = 0; camSnap = true; }, 420);
}
function project(pos, y) {
  vtmp.set(pos.x, y, pos.z).project(camera);
  if (vtmp.z > 1) return null;
  return { x: (vtmp.x * 0.5 + 0.5) * innerWidth, y: (-vtmp.y * 0.5 + 0.5) * innerHeight };
}
function wishVector() {
  let x = 0;
  let y = 0;
  if (keys['w'] || keys['arrowup']) y += 1;
  if (keys['s'] || keys['arrowdown']) y -= 1;
  if (keys['d'] || keys['arrowright']) x += 1;
  if (keys['a'] || keys['arrowleft']) x -= 1;
  if (joy.on) { x += joy.dx; y -= joy.dy; }
  const f = new THREE.Vector3();
  camera.getWorldDirection(f);
  f.y = 0;
  if (f.lengthSq() < 1e-6) f.set(0, 0, -1);
  f.normalize();
  const r = new THREE.Vector3(-f.z, 0, f.x);
  const v = new THREE.Vector3().addScaledVector(r, x).addScaledVector(f, y);
  if (v.length() > 1) v.normalize();
  sim.move.x = v.x;
  sim.move.z = v.z;
}

function partyIds() { return save.party.filter(Boolean); }
function ensureRoster(id) { save.roster[id] ||= { lv: 1, gear: {} }; }

function enterHub() {
  ending = null;
  cine = null;
  document.body.classList.remove('cine');
  run = null;
  for (const b of built) dropGroup(scene, b.view);
  built = [];
  sim.mode = 'hub';
  sim.hold = false;
  sim.cleared = true;
  clearFoeLabels();
  combat.clearFoes();
  sim.rects = [{ x0: -30, x1: 30, z0: -30, z1: 30 }];
  sim.blocks = [
    { x: 0, z: 0, r: 1.7 },
    { x: -10, z: -7, r: 2.2 }, { x: 9, z: -8, r: 2.2 }, { x: -9, z: 8, r: 2.2 },
    { x: -6.2, z: 4.2, r: 1.3 },
  ];
  hub.group.visible = true;
  tagLamps(hub.lamps);
  lookAtTheme(HUB_LOOK);
  combat.spawnParty(save, 0.8, 5.2);
  sim.draught.n = 3;
  sim.draught.cd = 0;
  sim.coachCalm = false;
  if (coach) coach.dismiss();
  setMood('hub');
  $('title').classList.add('hidden');
  $('intro').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('overlay').classList.add('hidden');
  closePanel();
  toast('Greenhollow beacon', 'Edda sets the squad. Pip spends shards. The mill door keeps the vault.');
  ads('stop');
}
function clearFoeLabels() {
  for (const e of sim.foes) if (e.el) e.el.remove();
  for (const h of sim.heroes) if (h.el) { h.el.remove(); h.el = null; }
}

function startRun(mode, vaultDate) {
  const today = londonDate();
  const date = mode === 'daily' && vaultDate === today ? vaultDate : today;
  const seed = mode === 'daily' ? dailyVaultSeed(date) : (hashSeed('vael-endless-' + date) ^ (Math.floor(Math.random() * 1e9) >>> 0));
  const rooms = makeRooms(seed, mode === 'daily' ? 9 : 9, 0);
  run = {
    mode, seed, date, rooms, index: 0, door: false,
    shards: { ash: 0, bright: 0, lantern: 0 },
    gear: [], kills: 0, bosses: 0, chambers: 0, ms: 0, t0: performance.now(), won: false,
  };
  sim.run = run;
  sim.draught.n = 3;
  sim.draught.cd = 0;
  sim.hold = true;
  sim.coachCalm = false;
  ending = null;
  $('overlay').classList.add('hidden');
  $('hurt').style.opacity = 0;
  hub.group.visible = false;
  setMood('explore');
  ads('start');
  fade(() => enterRoom(0, true));
}

function enterRoom(index, first) {
  if (index >= run.rooms.length) {
    const last = run.rooms[run.rooms.length - 1];
    const more = makeRooms(run.seed ^ Math.imul(index + 3, 131), 9, index, last ? last.x1 + 8 : 420);
    run.rooms.push(...more);
  }
  const room = run.rooms[index];
  run.index = index;
  run.door = room.kind === 'rest';
  const view = buildChamber(G, room);
  scene.add(view.group);
  built.push({ room, view });
  while (built.length > 2) dropGroup(scene, built.shift().view);
  const prev = run.rooms[index - 1];
  sim.rects = roomRects(room, prev, run.door);
  sim.blocks = [];
  sim.depth = index;
  sim.mul = 1 + index * 0.075;
  sim.mode = 'run';
  sim.hold = false;
  combat.clearFoes();
  combat.place(room.x0 + 3.1, 0);
  tagLamps(view.lamps);
  lookAtTheme(THEMES[room.theme] || THEMES.crypt);
  if (room.kind === 'boss') {
    combat.spawnPack(room.pack);
    sim.cleared = false;
    const b = BOSSES[room.boss];
    beginCine(b);
  } else   run.chambers = index + (room.kind === 'boss' ? 0 : 1);
  if (room.kind === 'rest') {
    sim.cleared = true;
    if (view.door) { view.door.userData.open = true; view.door.position.y = -2.6; }
    for (const h of sim.heroes) if (!h.down) h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.38));
    toast(room.name, 'A quiet shrine. The squad breathes.');
    snd.heal();
  } else {
    combat.spawnPack(room.pack);
    sim.cleared = false;
    toast(room.name, THEMES[room.theme].blurb);
  }
  if (!first) snd.click();
  setMood(room.kind === 'boss' ? 'boss' : 'explore');
  offerCoach();
}

function offerCoach() {
  if (!coach) return;
  if (!run || run.index !== 0) {
    if (coach.running) coach.dismiss();
    return;
  }
  const replay = coachReplay;
  coachReplay = false;
  if (!shouldShowCoach({ seen: readSeen(), replay, chamber: 0 })) {
    if (coach.running && !coach.locked) coach.dismiss();
    return;
  }
  coach.begin();
}

function roomRects(room, prev, door) {
  const rects = [{ x0: room.x0 + 1.2, x1: room.x1 - 1.15, z0: room.z0 + 1.15, z1: room.z1 - 1.15 }];
  if (prev) rects.push({ x0: prev.x1 - 0.4, x1: room.x0 + 1.2, z0: -2.5, z1: 2.5 });
  if (door) {
    const next = run.rooms[room.index + 1];
    if (next) {
      rects.push({ x0: room.x1 - 1.2, x1: next.x0 + 1.4, z0: -2.5, z1: 2.5 });
      rects.push({ x0: next.x0 + 1.2, x1: next.x1 - 1.15, z0: next.z0 + 1.15, z1: next.z1 - 1.15 });
    }
  }
  return rects;
}
function openDoor() {
  if (!run || run.door) return;
  combat.vacuum();
  run.door = true;
  const view = built[built.length - 1]?.view;
  if (view?.door) view.door.userData.open = true;
  const room = run.rooms[run.index];
  sim.rects = roomRects(room, run.rooms[run.index - 1], true);
  run.chambers = run.index + 1;
  if (room.kind === 'cache' || room.kind === 'boss') {
    const g = rollGear(run.index, room.kind === 'boss');
    run.gear.push(g);
    toast('The chest gives up a ' + RARITY[g.rarity].name.toLowerCase() + ' ' + g.name, 'It will be in the stash if you leave with it.');
  }
  for (const h of sim.heroes) if (!h.down && h.hp > 0) h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.08));
  for (const h of sim.heroes) if (h.down && !h.leader) { h.down = false; h.hp = Math.round(h.maxHp * 0.45); h.char.holder.visible = true; }
  setMood('explore');
}
function rollGear(depth, boss) {
  const r = Math.random();
  const rarity = boss ? (r < 0.4 ? 2 : 1) : (r < 0.07 + depth * 0.015 ? 2 : r < 0.42 ? 1 : 0);
  const pool = GEAR.filter((g) => g.rarity === rarity);
  const src = pool[Math.floor(Math.random() * pool.length)] || GEAR[0];
  return { ...src, uid: Math.random().toString(36).slice(2, 8) };
}

function beginCine(boss) {
  cine = { t: 0, boss };
  sim.hold = true;
  document.body.classList.add('cine');
  $('bosscard').classList.remove('hidden');
  $('bosscard').querySelector('.bc1').textContent = boss.name;
  $('bosscard').querySelector('.bc2').textContent = boss.title || '';
  const card = $('bosscard');
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  snd.bell(0.55, 0.72);
  setMood('boss');
}
function endCine() {
  cine = null;
  sim.hold = false;
  document.body.classList.remove('cine');
  setTimeout(() => $('bosscard').classList.add('hidden'), 400);
}

function bank(fraction) {
  if (!run) return;
  for (const k of SHARD_KEY) save.shards[k] = (save.shards[k] | 0) + Math.floor((run.shards[k] | 0) * fraction);
  if (fraction >= 1) save.stash.push(...run.gear);
  else if (fraction > 0 && run.gear[0]) save.stash.push(run.gear[0]);
  save.stash = save.stash.slice(-18);
  run.shards = { ash: 0, bright: 0, lantern: 0 };
  run.gear = [];
  writeSave();
}
function beginWin() {
  if (!run || ending) return;
  ending = 'win';
  sim.hold = true;
  combat.vacuum();
  run.won = true;
  run.ms = performance.now() - run.t0;
  if (coach) coach.dismiss();
  run.chambers = Math.max(run.chambers, run.index + 1);
  const score = vaultScore(run);
  bank(1);
  if (run.mode === 'daily') {
    const best = save.bestDaily && save.bestDaily.date === run.date ? save.bestDaily.score : 0;
    if (score > best) save.bestDaily = { date: run.date, score };
  } else if (score > (save.bestEndless | 0)) save.bestEndless = score;
  writeSave();
  ads('break');
  ads('stop');
  setMood('hub');
  snd.level();
  $('toast').textContent = '';
  setTimeout(() => showEnd(score), 900);
}
function beginFail() {
  if (!run || ending) return;
  ending = 'dead';
  sim.hold = true;
  if (coach) coach.dismiss();
  combat.vacuum();
  run.ms = performance.now() - run.t0;
  ads('stop');
  setMood('down');
  $('hurt').style.opacity = 0.85;
  setTimeout(() => showEnd(vaultScore(run)), 1000);
}
function showEnd(score) {
  if (run && !run._earned) {
    try { run._earned = Shop.settleRun(run, score); } catch (e) { run._earned = { gleams: 0, xp: 0 }; }
  }
  const win = ending === 'win';
  const shards = walletValue(save.shards);
  const earned = (run && run._earned) || { gleams: 0, xp: 0 };
  const earn = (earned.gleams || earned.xp)
    ? `<p>Earned ${Shop.fmt(earned.gleams)} Gleams and ${earned.xp | 0} season XP. Cosmetic only.</p>`
    : '';
  $('overlay').classList.remove('hidden');
  $('overlay').innerHTML = `<div class="tbox">
    <div class="eyebrow">${win ? (run.mode === 'daily' ? 'Daily vault sealed' : 'The squad still stands') : 'The beacon goes dark'}</div>
    <div class="logo" style="font-size:min(42px,8vw)">${win ? 'Shards brought home' : 'You have fallen'}</div>
    <div class="score">${score}</div>
    <p>${win ? 'Greenhollow keeps the light a little longer.' : 'The vault keeps what you could not carry. A retreat saves half the shards in your hands.'}</p>
    <p>Chambers ${run.chambers} · bosses ${run.bosses} · ${Math.floor(run.ms / 1000)}s<br>Purse now ${shards} shards.</p>
    ${earn}
    <div id="boardnote" class="warn"></div>
    ${win && run.mode === 'daily' ? '<div class="btnrow"><button class="pbtn" id="end-challenge" type="button">Challenge a friend</button></div>' : ''}
    <div class="btnrow">
      ${win ? '<button class="pbtn go" id="end-again">Run the vault again</button>' : '<button class="pbtn go" id="end-retry">Retry</button>'}
      <button class="pbtn" id="end-camp">${win ? 'Back to the beacon' : 'Retreat with half'}</button>
    </div>
  </div>`;
  if (win && run.mode === 'daily') submitScore(score, run.ms);
  else if (!win) $('boardnote').textContent = 'Retry leaves these shards in the vault. Retreat keeps half.';
  const challengeBtn = $('end-challenge');
  if (challengeBtn) challengeBtn.onclick = () => shareDaily(score);
  $('end-camp').onclick = () => { if (!win) bank(0.5); fade(enterHub); };
  const again = $('end-again') || $('end-retry');
  again.onclick = () => { const mode = run.mode; fade(() => startRun(mode)); };
}

function shareDaily(score) {
  const listed = nick && isListedNickname(nick.nickname, board.lists());
  const composed = listed ? ((nick.avatar ? nick.avatar + ' ' : '') + nick.nickname) : '';
  shareChallenge({
    protocol: location.protocol,
    origin: location.origin,
    pathname: location.pathname,
    date: run && run.date,
    today: londonDate(),
    score,
    nick: composed,
    lists: board.lists(),
    avatars: AVATARS,
    portal: window.VAEL_PORTAL || '',
    navigator,
  }).then((res) => {
    if (res && res.method === 'copy' && res.ok) showCopied();
  }, () => {});
}

let copiedTimer = 0;
function showCopied() {
  const el = $('linkcopied');
  if (!el) return;
  el.classList.remove('hidden');
  clearTimeout(copiedTimer);
  copiedTimer = setTimeout(() => el.classList.add('hidden'), 1400);
}

function paintChallenge() {
  const box = $('challenge');
  const copy = $('challenge-copy');
  const go = $('challenge-go');
  if (!box || !copy) return;
  const launch = readLaunch(location.search, londonDate(), board.lists(), AVATARS);
  if (!launch) {
    box.classList.add('hidden');
    return;
  }
  copy.textContent = launch.text;
  box.classList.toggle('expired', launch.status !== 'live');
  box.classList.remove('hidden');
  if (go) go.classList.toggle('hidden', launch.status !== 'live');
}

function beginChallenge(date) {
  const launch = readLaunch(location.search, londonDate(), board.lists(), AVATARS);
  if (!launch || launch.status !== 'live' || launch.date !== londonDate() || date !== launch.date) {
    paintChallenge();
    return;
  }
  save = loadSave() || freshSave();
  writeSave();
  try { Shop.migrateFromVault(save); } catch (e) { /* cosmetic purse only */ }
  paintPurse();
  $('title').classList.add('hidden');
  $('intro').classList.add('hidden');
  $('hud').classList.remove('hidden');
  combat.spawnParty(save, 0.8, 5.2);
  startRun('daily', launch.date);
}

async function submitScore(score, runMs) {
  const note = $('boardnote');
  if (!note) return;
  if (!nick) nick = nicknameFromLists(board.lists(), '');
  writeNick(nick);
  if (!isListedNickname(nick.nickname, board.lists())) {
    note.textContent = 'Nickname must be two words from the arcade list.';
    return;
  }
  note.textContent = 'Sending the score to the shared ledger…';
  const posted = await board.submitDaily({ nickname: nick.nickname, avatar: nick.avatar, score, runMs });
  if (!note.isConnected) return;
  const r = posted.week;
  const day = posted.day;
  if (r.ok && day.ok) note.textContent = nick.avatar + ' ' + nick.nickname + ' is on the ledger.';
  else if (r.unsupported || day.unsupported) note.textContent = 'The ledger refused this score. It\'s saved on this device.';
  else if (r.ok) note.textContent = nick.avatar + ' ' + nick.nickname + ' is on the weekly ledger. Today’s board did not take the score.';
  else if (day.ok) note.textContent = nick.avatar + ' ' + nick.nickname + ' is on today’s ledger. The weekly board did not take the score.';
  else note.textContent = 'Your score is saved on this device. ' + (r.error || day.error || 'The ledger did not answer.');
}

function ads(name) {
  const y = window.Y8;
  if (window.VAEL_PORTAL !== 'y8' || !y) return;
  try {
    if (name === 'start') y.gameplayStart?.();
    if (name === 'stop') y.gameplayStop?.();
    if (name === 'break') y.commercialBreak?.(() => {});
  } catch (e) { /* stubs only */ }
}

function showPause() {
  if (!run || ending || panel) return;
  sim.hold = true;
  const s = save.settings;
  $('overlay').classList.remove('hidden');
  $('overlay').innerHTML = `<div class="tbox">
    <div class="eyebrow">Paused</div>
    <div class="logo" style="font-size:40px">Hold the door</div>
    <p>Volume</p>
    <input id="vol" class="slider" type="range" min="0" max="100" value="${Math.round((s.volume ?? 0.85) * 100)}">
    <div class="btnrow">
      <button class="pbtn" id="p-mute">${s.mute ? 'Unmute' : 'Mute'}</button>
      <button class="pbtn" id="p-q">Graphics: ${s.quality}</button>
      <button class="pbtn go" id="p-go">Resume</button>
      <button class="pbtn" id="p-style">Style shop</button>
      <button class="pbtn" id="p-season">Season</button>
      <button class="pbtn" id="p-out">Abandon (keep half)</button>
    </div>
    <div class="info">${howText()}</div>
  </div>`;
  $('vol').oninput = (e) => { save.settings.volume = e.target.value / 100; audioSettings(save.settings); writeSave(); };
  $('p-mute').onclick = () => { save.settings.mute = !save.settings.mute; audioSettings(save.settings); writeSave(); showPause(); };
  $('p-q').onclick = () => {
    const order = ['auto', 'low', 'medium', 'high'];
    save.settings.quality = order[(order.indexOf(save.settings.quality) + 1) % 4];
    if (save.settings.quality === 'auto') tier = detectTier();
    applyTier(effTier());
    writeSave();
    showPause();
  };
  $('p-go').onclick = () => { $('overlay').classList.add('hidden'); if (!cine) sim.hold = false; };
  $('p-style').onclick = () => openAtelier('shop');
  $('p-season').onclick = () => openAtelier('season');
  $('p-out').onclick = () => { bank(0.5); fade(enterHub); };
  ads('stop');
}

function howText() {
  return IS_TOUCH
    ? '<b>Phone.</b> Drag the stick to move. The buttons are attack-focus, two skills, a draught and the door. Tap a foe to mark them. Tap a squad card to switch leader. The squad follows.'
    : '<b>Keys.</b> WASD moves. Click a foe to mark them, click the ground to walk. 1 and 2 are the leader’s skills, Q is a draught, F marks the nearest foe, E talks in the village, Esc pauses, M mutes. Click a squad card or press Tab to switch leader.';
}
function creditsText() {
  return `<p><b>Shards of Vael</b> is an original world by Rob, his son and the people of Greenhollow. No names or places are taken from any other game.</p>
  <p>3D models and sound effects: <b>Kenney</b> (kenney.nl), CC0. Kits used: Mini Characters, Mini Dungeon, Fantasy Town, Graveyard, Nature, Survival.</p>
  <p>Music, CC0: Ruhinre “Whispers in the Fog”, RandomMind “Lament for a Warrior’s Soul”, congusbongus “Ancient caverns”.</p>
  <p>Fonts: Cinzel (Natanael Gama) and EB Garamond (Georg Duffner, Octavio Pardo), SIL Open Font Licence. Engine: three.js, MIT.</p>
  <p>The Style shop, season cloth, crests, frames and weapon trails are drawn in the game. Gleams are earned by playing. They are not for sale.</p>`;
}

function openPanel(title, html) {
  panel = title;
  sim.hold = true;
  $('ptitle').textContent = title;
  $('pbody').innerHTML = html;
  $('panel').classList.remove('hidden');
  snd.click();
}
function closePanel() {
  $('panel').classList.add('hidden');
  panel = null;
  if (!ending && !cine && $('overlay').classList.contains('hidden')) sim.hold = false;
  writeSave();
}

function openSquad() {
  const lines = HERO_ORDER.map((id) => {
    const def = HEROES[id];
    const on = save.unlocked[id];
    const rec = save.roster[id] || { lv: 1, gear: {} };
    const st = on ? heroStats(def, rec.lv || 1, rec.gear) : null;
    const inParty = save.party.includes(id);
    const gear = on ? SLOTS.map((s) => rec.gear?.[s.id]?.name || '—').join(' · ') : '';
    return `<div class="card">
      <h3>${def.name} <span class="r0">${def.role}</span> ${save.leader === id ? '· leader' : ''}</h3>
      <p>${def.blurb}</p>
      ${on ? `<p>Level ${rec.lv} · ${st.maxHp} life · ${Math.round(st.dmg)} damage · armour ${Math.round(st.armor)}</p><p>${gear}</p>
        <div class="row">
          <button class="mini ${inParty ? 'on' : ''}" data-act="party" data-id="${id}">${inParty ? 'In the squad' : 'Leave them'}</button>
          <button class="mini" data-act="lead" data-id="${id}">Lead</button>
          <button class="mini" data-act="lv" data-id="${id}">${rec.lv >= LEVEL_CAP ? 'Max level' : 'Raise to ' + (rec.lv + 1) + ' · ' + levelCost(rec.lv) + ' shards'}</button>
        </div>
        <p>${def.skills.map((s) => SKILLS[s].icon + ' ' + SKILLS[s].name).join(' · ')}</p>`
      : `<p>Not recruited. ${def.recruit} shards.</p><button class="mini" data-act="hire" data-id="${id}">Recruit</button>`}
    </div>`;
  }).join('');
  const bark = BARKS.edda[Math.floor(Math.random() * BARKS.edda.length)];
  openPanel('Edda’s post', `<p><i>${bark}</i></p><p>Squad of four. You lead one. The others follow and fight.</p>${lines}`);
  wirePanel();
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function slotLabel(id) {
  const s = SLOTS.find((x) => x.id === id);
  return s ? s.name : (id || '');
}
function openShop(opts = {}) {
  const box = $('panel');
  if (!opts.keep) {
    if (panel === 'Pip’s stall' && box) shopScroll = box.scrollTop;
    else shopScroll = 0;
  }
  const purse = `Purse: <span class="ash">${save.shards.ash} ash</span> · <span class="bright">${save.shards.bright} bright</span> · <span class="lantern">${save.shards.lantern} lantern</span> (${walletValue(save.shards)})`;
  const stock = GEAR.map((g) => `<div class="row card"><div><b class="r${g.rarity}">${esc(g.name)}</b><br>${RARITY[g.rarity].name} ${g.slot} · ${esc(statLine(g))}</div><button class="mini" data-act="buy" data-id="${g.id}">${g.cost} shards</button></div>`).join('');
  const ash = save.stash.filter((g) => g && g.rarity === 0);
  const ashSum = ash.reduce((n, g) => n + salvageValue(g), 0);
  const bulk = ash.length >= 2
    ? `<button class="mini sellash" type="button" data-act="sellash">Sell Ash spares (+${ashSum} ash)</button>`
    : '';
  const stash = save.stash.length ? `<div class="stash-list">${save.stash.map((g, i) => `<div class="gcard">
      <div class="gcopy"><b class="r${g.rarity | 0}">${esc(g.name)}</b><small>${esc(RARITY[g.rarity] ? RARITY[g.rarity].name : 'Ash')} · ${esc(slotLabel(g.slot))} · ${esc(statLine(g) || '—')}</small></div>
      <div class="gacts"><button class="mini" type="button" data-act="equip" data-i="${i}">Equip</button><button class="mini sell" type="button" data-act="sell" data-i="${i}">Sell (+${salvageValue(g)} ash)</button></div>
    </div>`).join('')}</div>` : '<p>Nothing waiting.</p>';
  const bark = BARKS.pip[Math.floor(Math.random() * BARKS.pip.length)];
  openPanel('Pip’s stall', `<p><i>${esc(bark)}</i></p><p>${purse}</p><h3 class="shophead">Stash</h3>${bulk}${stash}<h3 class="shophead">For sale</h3>${stock}<p>Equipping asks which guardian wears it.</p>`);
  if (box) box.scrollTop = shopScroll;
  wirePanel();
}
function openGate() {
  const date = londonDate();
  const best = save.bestDaily && save.bestDaily.date === date ? save.bestDaily.score : 0;
  openPanel('The mill door', `<p>Under the Mill of Ashes the vault is the same for everyone until London dawn (${date}). Then it rearranges.</p>
    <p>Today’s best on this device: ${best}. Endless best: ${save.bestEndless | 0}.</p>
    <div class="btnrow">
      <button class="pbtn go" data-act="daily">Enter the daily vault</button>
      <button class="pbtn" data-act="endless">Endless descent</button>
    </div>
    <p>Eight chambers, then a keeper. Endless does not end until you do. Only the daily vault is sent to the shared ledger: today’s board, this week, and all time.</p>`);
  wirePanel();
}
function openBoard() {
  let ticket = 0;
  openPanel('Notice board', `<p>Names on the ledger are two words from the arcade list. No free names.</p>
    <p>Your mark: <b id="nicknow">${nick ? nick.avatar + ' ' + nick.nickname : '…'}</b></p>
    <div class="btnrow"><button class="mini" id="reroll" type="button">Another name</button></div>
    <div class="btnrow" id="boardtabs">
      <button class="mini on" type="button" data-period="day">Today</button>
      <button class="mini" type="button" data-period="week">This week</button>
      <button class="mini" type="button" data-period="all">All time</button>
    </div>
    <div id="boardlist">Asking the ledger…</div>`);
  $('reroll').onclick = () => {
    nick = nicknameFromLists(board.lists(), nick && nick.nickname);
    writeNick(nick);
    $('nicknow').textContent = nick.avatar + ' ' + nick.nickname;
  };
  const show = (period) => {
    const mine = ++ticket;
    $('boardtabs').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.period === period));
    const el = $('boardlist');
    if (el) el.textContent = 'Asking the ledger…';
    const ask = period === 'day' ? board.scores('day', londonDate()) : board.scores(period);
    ask.then((r) => {
      if (mine !== ticket) return;
      const box = $('boardlist');
      if (!box) return;
      if (!r.ok && r.unsupported) {
        box.innerHTML = `<p class="warn">The ledger refused this score. It's saved on this device.</p>`;
        return;
      }
      if (!r.ok) { box.innerHTML = `<p class="warn">${r.error || 'No answer.'}</p>`; return; }
      if (!r.entries.length) {
        const empty = period === 'day'
          ? 'No guardians on today’s ledger yet. Run the daily vault.'
          : period === 'all'
            ? 'No guardians on the all-time ledger yet.'
            : `No scores for ${r.weekKey || 'this week'} yet.`;
        box.innerHTML = `<p>${empty}</p>`;
        return;
      }
      box.innerHTML = r.entries.map((e, i) => `<div class="row"><span>${i + 1}. ${e.avatar || ''} ${e.nickname}</span><b>${e.score}</b></div>`).join('');
    });
  };
  $('boardtabs').querySelectorAll('button').forEach((b) => { b.onclick = () => show(b.dataset.period); });
  show('day');
}
function wirePanel() {
  $('pbody').querySelectorAll('[data-act]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.id;
      const act = b.dataset.act;
      if (act === 'daily') { closePanel(); startRun('daily'); }
      else if (act === 'endless') { closePanel(); startRun('endless'); }
      else if (act === 'hire') hire(id);
      else if (act === 'party') toggleParty(id);
      else if (act === 'lead') { if (save.unlocked[id] && save.party.includes(id)) { save.leader = id; openSquad(); } }
      else if (act === 'lv') upgrade(id);
      else if (act === 'buy') buy(b.dataset.id);
      else if (act === 'equip') askEquip(+b.dataset.i);
      else if (act === 'sell') sellOne(+b.dataset.i);
      else if (act === 'sellash') sellSpares();
    };
  });
}
function hire(id) {
  const def = HEROES[id];
  if (save.unlocked[id]) return;
  if (!spendShards(save.shards, def.recruit)) { toast('Not enough shards.'); return; }
  save.unlocked[id] = true;
  ensureRoster(id);
  const empty = save.party.indexOf(null);
  if (empty >= 0) save.party[empty] = id;
  snd.quest();
  toast(def.name + ' joins', 'Set them in the squad at Edda’s post.');
  openSquad();
}
function toggleParty(id) {
  if (!save.unlocked[id]) return;
  const i = save.party.indexOf(id);
  if (i >= 0) {
    if (partyIds().length <= 1) { toast('Someone has to lead.'); return; }
    save.party[i] = null;
    if (save.leader === id) save.leader = partyIds()[0];
  } else {
    if (partyIds().length >= 4) { toast('Four is a full squad.'); return; }
    const empty = save.party.indexOf(null);
    if (empty >= 0) save.party[empty] = id;
    else save.party.push(id);
  }
  openSquad();
}
function upgrade(id) {
  ensureRoster(id);
  const rec = save.roster[id];
  if (rec.lv >= LEVEL_CAP) return;
  const cost = levelCost(rec.lv);
  if (!spendShards(save.shards, cost)) { toast('Pip shakes his head.', 'That costs ' + cost + ' shards.'); return; }
  rec.lv += 1;
  snd.level();
  toast(HEROES[id].name + ' is level ' + rec.lv);
  openSquad();
}
function buy(gid) {
  const g = GEAR.find((x) => x.id === gid);
  if (!g) return;
  if (!spendShards(save.shards, g.cost)) { toast('Not enough shards.'); return; }
  save.stash.push({ ...g, uid: Math.random().toString(36).slice(2, 8) });
  snd.coin();
  openShop();
}
function sellOne(index) {
  const gained = sellStashItem(save, index);
  if (!gained) return;
  writeSave();
  snd.coin();
  openShop();
}
function sellSpares() {
  const gained = sellAshSpares(save);
  if (!gained) return;
  writeSave();
  snd.coin();
  openShop();
}
const MARK = { upgrade: 'Upgrade', sidegrade: 'Sidegrade', downgrade: 'Downgrade' };
function askEquip(index) {
  const g = save.stash[index];
  if (!g) return;
  const box = $('panel');
  if (panel === 'Pip’s stall' && box) shopScroll = box.scrollTop;
  const buttons = partyIds().map((id) => {
    ensureRoster(id);
    const worn = save.roster[id].gear[g.slot] || null;
    const cmp = slotCompare(g, worn);
    return `<button class="who" type="button" data-who="${id}"><span class="whoname">${esc(HEROES[id].name)}</span><span class="mark ${cmp.mark}">${MARK[cmp.mark]}</span><span class="cmp">${esc(cmp.line)}</span></button>`;
  }).join('');
  openPanel('Who wears it?', `<p class="r${g.rarity}"><b>${esc(g.name)}</b> <span class="gslot">${esc(RARITY[g.rarity] ? RARITY[g.rarity].name : '')} ${esc(slotLabel(g.slot))}</span></p><p>${esc(statLine(g))}</p><div class="who-list" id="who">${buttons}</div>`);
  $('who').querySelectorAll('[data-who]').forEach((b) => b.onclick = () => {
    const id = b.dataset.who;
    ensureRoster(id);
    if (!equipStashItem(save, index, id)) return;
    snd.loot();
    writeSave();
    if (sim.mode === 'hub') combat.spawnParty(save, combat.leader().pos.x, combat.leader().pos.z);
    openShop({ keep: true });
  });
}

function interact() {
  if (sim.mode !== 'hub' || panel || ending) return;
  const L = combat.leader();
  if (!L) return;
  let best = null;
  let bd = 3.3;
  for (const id of ['pip', 'edda', 'board', 'gate']) {
    const p = hub.spots[id];
    const d = Math.hypot(L.pos.x - p.x, L.pos.z - p.z);
    if (d < bd) { bd = d; best = id; }
  }
  if (best === 'pip') openShop();
  else if (best === 'edda') openSquad();
  else if (best === 'board') openBoard();
  else if (best === 'gate') openGate();
}

const partyCards = new Map();
function syncParty() {
  const box = $('party');
  let hint = box.querySelector('.partyhint');
  if (!hint) {
    hint = document.createElement('div');
    hint.className = 'partyhint';
    hint.textContent = '[Tab]';
    hint.setAttribute('aria-hidden', 'true');
    box.appendChild(hint);
  }
  const heroes = sim.heroes;
  const look = heroes[0] && heroes[0]._style;
  const frame = look && look.frameStyle ? ('frame-' + look.frameStyle) : '';
  const crestOn = !!(look && look.crestStyle);
  const seen = new Set();
  let prev = null;
  for (const h of heroes) {
    let card = partyCards.get(h.id);
    if (!card || !card.isConnected) {
      card = document.createElement('div');
      card.className = 'pf';
      card.dataset.id = h.id;
      card.setAttribute('role', 'button');
      card.tabIndex = -1;
      const pn = document.createElement('div');
      pn.className = 'pn';
      const crest = document.createElement('i');
      crest.className = 'pcrest';
      const name = document.createTextNode('');
      const role = document.createElement('i');
      pn.append(crest, name, role);
      const bar = document.createElement('div');
      bar.className = 'bar';
      const fill = document.createElement('div');
      bar.appendChild(fill);
      card.append(pn, bar);
      card._crest = crest;
      card._name = name;
      card._role = role;
      card._fill = fill;
      partyCards.set(h.id, card);
    }
    seen.add(h.id);
    if (card._name.nodeValue !== h.name) card._name.nodeValue = h.name;
    if (card._role.textContent !== h.role) card._role.textContent = h.role;
    card._crest.style.display = crestOn ? 'inline-block' : 'none';
    const cls = 'pf' + (frame ? ' ' + frame : '') + (h.leader ? ' lead' : '') + (h.down ? ' down' : '');
    if (card.className !== cls) card.className = cls;
    const pct = Math.max(0, 100 * h.hp / Math.max(1, h.maxHp));
    card._fill.style.width = pct + '%';
    if (card.parentNode !== box || card.previousSibling !== prev) box.insertBefore(card, prev ? prev.nextSibling : box.firstChild);
    prev = card;
  }
  for (const [id, card] of partyCards) {
    if (!seen.has(id)) { card.remove(); partyCards.delete(id); }
  }
}
function drawHUD() {
  const L = combat.leader();
  syncParty();
  const purse = sim.mode === 'run' && run
    ? `<div class="ash">${run.shards.ash} ash</div><div class="bright">${run.shards.bright} bright</div><div class="lantern">${run.shards.lantern} lantern</div>`
    : `<div class="ash">${save.shards.ash} ash</div><div class="bright">${save.shards.bright} bright</div><div class="lantern">${save.shards.lantern} lantern</div>`;
  $('wallet').innerHTML = purse;
  if (sim.mode === 'hub') $('objective').innerHTML = '<b>Greenhollow</b><br>Talk to Edda, Pip, the board, or the mill door.';
  else if (run) {
    const room = run.rooms[run.index];
    const label = run.mode === 'daily' ? `Daily vault · ${Math.min(9, run.index + 1)} / 9` : `Endless · chamber ${run.index + 1}`;
    $('objective').innerHTML = `<b>${label}</b><br>${room ? room.name : ''} · ${room && room.kind === 'boss' ? 'the keeper' : room ? room.kind : ''}`;
  }
  const boss = sim.foes.find((e) => e.boss && !e.down);
  const bar = $('bossbar');
  if (boss && !cine) {
    bar.classList.remove('hidden');
    bar.querySelector('.bn').textContent = boss.name;
    bar.querySelector('.bt').textContent = boss.title || '';
    bar.querySelector('.bb div').style.width = Math.max(0, 100 * boss.hp / boss.maxHp) + '%';
  } else bar.classList.add('hidden');
  if (L) {
    const box = $('hotbar');
    if (box.dataset.who !== L.id) {
      box.dataset.who = L.id;
      const k = IS_TOUCH ? '' : (s) => `<span class="k">${s}</span>`;
      const key = (s) => (IS_TOUCH ? '' : `<span class="k">${s}</span>`);
      box.innerHTML = '';
      const mk = (icon, keyName, fn, sub) => {
        const b = document.createElement('button');
        b.className = 'slot';
        b.innerHTML = `${key(keyName)}${icon}${sub ? `<small>${sub}</small>` : ''}<div class="cd hidden"></div>`;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlock(); fn(); });
        box.appendChild(b);
        return b;
      };
      box._a = mk('🎯', 'F', () => {
        const t = nearestFoe();
        if (t) { sim.focus = t; sim.queued = null; sim.coachMark = (sim.coachMark | 0) + 1; }
      });
      box._s = L.skills.map((id, i) => mk(SKILLS[id].icon, String(i + 1), () => combat.cast(i)));
      box._d = mk('🧪', 'Q', () => combat.draught(), String(sim.draught.n));
    }
    L.skills.forEach((id, i) => {
      const b = box._s[i];
      const cd = L.cd[id] || 0;
      const el = b.querySelector('.cd');
      if (cd > 0.05) { el.classList.remove('hidden'); el.textContent = Math.ceil(cd); }
      else el.classList.add('hidden');
    });
    const d = box._d.querySelector('small');
    d.textContent = sim.draught.n;
    const dc = box._d.querySelector('.cd');
    if (sim.draught.cd > 0) { dc.classList.remove('hidden'); dc.textContent = Math.ceil(sim.draught.cd); }
    else dc.classList.add('hidden');
  }
  const spot = sim.mode === 'hub' ? nearSpot() : null;
  const btn = $('interact');
  if (spot && !panel) {
    btn.classList.remove('hidden');
    const names = { pip: 'Pip’s stall', edda: 'Edda’s post', board: 'Notice board', gate: 'Mill door' };
    btn.textContent = (IS_TOUCH ? '' : '[E] ') + names[spot];
  } else btn.classList.add('hidden');
  const hurt = L && !L.down && L.hp < L.maxHp * 0.3;
  $('hurt').style.opacity = hurt ? (0.35 + Math.sin(performance.now() * 0.008) * 0.2).toFixed(2) : (ending === 'dead' ? 0.7 : 0);
  $('btn-mute').textContent = save.settings.mute || save.settings.volume === 0 ? '🔇' : '🔊';
}
function nearSpot() {
  const L = combat.leader();
  if (!L) return null;
  let best = null;
  let bd = 3.3;
  for (const id of ['pip', 'edda', 'board', 'gate']) {
    const p = hub.spots[id];
    const d = Math.hypot(L.pos.x - p.x, L.pos.z - p.z);
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}
function nearestFoe() {
  const L = combat.leader();
  let best = null;
  let bd = 16;
  for (const e of sim.foes) {
    if (e.down) continue;
    const d = Math.hypot(e.pos.x - L.pos.x, e.pos.z - L.pos.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function drawLabels() {
  const seen = new Set();
  for (const a of sim.heroes.concat(sim.foes)) {
    if (!a.char.holder.visible || a.down && !a.ally) {
      if (a.el) a.el.style.display = 'none';
      continue;
    }
    const hurt = a.hp < a.maxHp - 0.5;
    if (!a.ally && !hurt) { if (a.el) a.el.style.display = 'none'; continue; }
    const s = project(a.pos, 1.55 * (a.scale || 1));
    if (!a.el) {
      a.el = document.createElement('div');
      a.el.className = 'tag';
      $('labels').appendChild(a.el);
    }
    seen.add(a.el);
    if (!s) { a.el.style.display = 'none'; continue; }
    a.el.style.display = '';
    a.el.style.left = s.x + 'px';
    a.el.style.top = s.y + 'px';
    a.el.className = 'tag' + (a.ally ? ' hero' : '') + (a.boss ? ' boss' : '') + (sim.focus === a ? ' focus' : '');
    const pct = Math.max(0, 100 * a.hp / a.maxHp);
    a.el.innerHTML = `<div class="hb"><i style="width:${pct}%"></i></div>`;
  }
}
function drawMap() {
  const c = $('minimap');
  const g = c.getContext('2d');
  const L = combat.leader();
  g.clearRect(0, 0, 150, 150);
  g.save();
  g.beginPath();
  g.arc(75, 75, 72, 0, 7);
  g.clip();
  g.fillStyle = '#14110e';
  g.fillRect(0, 0, 150, 150);
  if (L) {
    const scale = sim.mode === 'hub' ? 3.2 : 4.2;
    const px = (x, z) => [75 + (x - L.pos.x) * scale, 75 + (z - L.pos.z) * scale];
    if (run && sim.mode === 'run') {
      const room = run.rooms[run.index];
      if (room) {
        g.strokeStyle = '#6a5434';
        g.strokeRect(...px(room.x0, room.z0), room.w * scale, room.d * scale);
      }
    }
    for (const e of sim.foes) if (!e.down) {
      const [x, y] = px(e.pos.x, e.pos.z);
      g.fillStyle = e.boss ? '#ff5a3a' : '#c45a48';
      g.fillRect(x - 2, y - 2, e.boss ? 5 : 3, e.boss ? 5 : 3);
    }
    for (const h of sim.heroes) if (!h.down) {
      const [x, y] = px(h.pos.x, h.pos.z);
      g.fillStyle = h.leader ? '#f0e2c0' : '#8fbf6a';
      g.beginPath(); g.arc(x, y, h.leader ? 3.5 : 2.4, 0, 7); g.fill();
    }
  }
  g.restore();
}

function consumeEvents() {
  const evs = sim.events.splice(0, sim.events.length);
  let failed = false;
  let boss = false;
  for (const e of evs) {
    if (e.type === 'float') spawnFloat(e);
    else if (e.type === 'snd') {
      const fn = snd[e.n];
      if (fn) fn();
    }     else if (e.type === 'toast' && e.text) toast(e.text, e.sub || '');
    else if (e.type === 'lead' && e.id && save.leader !== e.id) {
      save.leader = e.id;
      writeSave();
    }
    else if (e.type === 'clear' && run && !ending) openDoor();
    else if (e.type === 'fail') failed = true;
    else if (e.type === 'bossdown') boss = true;
  }
  if (boss && run && run.mode === 'daily' && !ending) beginWin();
  else if (boss && run && run.mode === 'endless') toast('The keeper falls', 'The vault goes on. It always goes on.');
  else if (failed && !ending) beginFail();
}
const floats = [];
function spawnFloat(e) {
  const el = document.createElement('div');
  el.className = 'ft ' + (e.kind || 'dmg');
  el.textContent = e.text;
  $('labels').appendChild(el);
  floats.push({ el, x: e.x, y: e.y, z: e.z, t: 0 });
}

function updateCamera(dt) {
  const L = combat.leader();
  const focus = L ? L.pos : new THREE.Vector3();
  let yaw = Math.PI / 4;
  sim.zoomPunch = Math.max(0, (sim.zoomPunch || 0) - dt * 3.4);
  let dist = camDist * (1 - 0.16 * (sim.zoomPunch || 0));
  if (cine) {
    cine.t += dt;
    yaw += Math.sin(cine.t * 0.7) * 0.4;
    dist *= 0.86;
    if (cine.t > 2.7) endCine();
  }
  const off = new THREE.Vector3(Math.sin(yaw) * dist, dist * 0.7, Math.cos(yaw) * dist);
  const dest = focus.clone().add(off);
  if (camSnap) { camera.position.copy(dest); look.set(focus.x, 1.1, focus.z); camSnap = false; }
  else {
    const k = 1 - Math.pow(0.14, Math.max(0.001, dt));
    camera.position.lerp(dest, Math.min(1, k * 0.65));
    look.lerp(vtmp.set(focus.x, 1.05, focus.z), Math.min(1, k * 0.8));
  }
  if (sim.shake > 0) {
    camera.position.x += (Math.random() - 0.5) * sim.shake;
    camera.position.y += (Math.random() - 0.5) * sim.shake * 0.5;
    sim.shake = Math.max(0, sim.shake - dt * 1.3);
  }
  camera.lookAt(look);
  if (L) {
    sun.position.set(L.pos.x + 12, 22, L.pos.z + 8);
    sun.target.position.set(L.pos.x, 0, L.pos.z);
    rim.position.set(L.pos.x - 10, 8, L.pos.z - 6);
    key.position.set(L.pos.x + 1.2, 3.4, L.pos.z + 1.2);
    updateLamps(L.pos);
    if (sky.visible) sky.position.set(L.pos.x, 0, L.pos.z);
  }
  if (sim.focus && !sim.focus.down) {
    focusRing.visible = true;
    focusRing.position.set(sim.focus.pos.x, 0.06, sim.focus.pos.z);
    const s = 0.8 + (sim.focus.scale || 1) * 0.35;
    focusRing.scale.set(s, s, s);
  } else focusRing.visible = false;
}

let fpsN = 0;
let fpsT = 0;
let watched = false;
function watchFps(dt) {
  if (save.settings.quality !== 'auto' || document.hidden || sim.hold) return;
  fpsN++; fpsT += dt;
  if (fpsT < 4 || watched) return;
  const fps = fpsN / fpsT;
  fpsN = 0; fpsT = 0;
  if (fps < 30 && tier !== 'low' && started) {
    tier = tier === 'high' ? 'medium' : 'low';
    applyTier(tier);
    toast('Graphics set to ' + tier, 'The device asked for a lighter picture. Change it from the pause menu.');
    if (tier === 'low') watched = true;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min(0.05, clock.getDelta());
  if (!started || !sim) {
    renderer.render(scene, camera);
    return;
  }
  let dt = raw;
  if (sim.hitstop > 0) { sim.hitstop -= raw; dt *= 0.06; }
  if (cine) dt *= 0.55;
  if (!document.hidden) {
    wishVector();
    if (!sim.hold && !panel && !ending) combat.update(dt);
    else combat.update(0);
    if (run && !ending) {
      const L = combat.leader();
      const room = run.rooms[run.index];
      const view = built[built.length - 1]?.view;
      if (view?.door?.userData.open) view.door.position.y += (-2.6 - view.door.position.y) * Math.min(1, dt * 3);
      const pastDoor = run.door && L && room && L.pos.x > room.x1 + 0.6;
      const dailyBoss = run.mode === 'daily' && room && room.kind === 'boss';
      if (pastDoor && !dailyBoss) enterRoom(run.index + 1, false);
      const fighting = sim.foes.some((e) => !e.down && Math.hypot(e.pos.x - L.pos.x, e.pos.z - L.pos.z) < 14);
      if (!cine && !ending) setMood(room && room.kind === 'boss' && fighting ? 'boss' : fighting ? 'fight' : 'explore');
    }
    consumeEvents();
    updateCamera(dt);
    drawHUD();
    drawLabels();
    if ((frame.n = (frame.n || 0) + 1) % 8 === 0) drawMap();
    for (const f of [...floats]) {
      f.t += raw;
      const s = project(f, f.y + f.t * 0.8);
      if (s) { f.el.style.left = s.x + 'px'; f.el.style.top = s.y + 'px'; }
      f.el.style.opacity = String(1 - Math.max(0, f.t - 0.45) / 0.4);
      if (f.t > 0.9) { f.el.remove(); floats.splice(floats.indexOf(f), 1); }
    }
    if (hub?.flies) {
      const on = hub.group.visible && effTier() !== 'low';
      hub.flies.visible = on;
      if (on) tickFireflies(hub.flies, now * 0.001);
    }
    for (const s of hub?.flames || []) {
      const b = s.userData.base || 1;
      const k = 1 + Math.sin(now * 0.01) * 0.08;
      s.scale.set(b * k, b * 1.35, 1);
    }
    watchFps(raw);
    if (coach && coach.running) {
      const L = combat.leader();
      const door = built[built.length - 1]?.view?.door;
      coach.tick({
        paused: !!(sim.hold || panel || ending || cine),
        leader: L ? { x: L.pos.x, z: L.pos.z } : null,
        allies: sim.heroes.filter((h) => !h.leader).map((h) => ({ x: h.pos.x, z: h.pos.z })),
        cast: sim.coachCast | 0,
        swing: sim.coachSwing | 0,
        mark: sim.coachMark | 0,
        shards: run ? (run.shards.ash | 0) + (run.shards.bright | 0) + (run.shards.lantern | 0) : 0,
        foes: sim.foes.filter((e) => !e.down).map((e) => ({ x: e.pos.x, y: 1.3, z: e.pos.z })),
        drops: sim.drops.map((d) => ({ x: d.x, y: 0.8, z: d.z })),
        door: door ? { x: door.position.x, y: 1.8, z: door.position.z } : null,
      }, raw);
    }
  }
  if (toastT > 0) { toastT -= raw; if (toastT <= 0) $('toast').textContent = ''; }
  post.render(now * 0.001);
}
const clock = new THREE.Clock();

function typingTarget(e) {
  const t = (e && e.target) || document.activeElement;
  if (!t || !t.tagName) return false;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!t.isContentEditable;
}
function canLeadNow() {
  if (!started || !sim || !combat) return false;
  if (panel || ending || cine || sim.hold) return false;
  const overlay = $('overlay');
  if (overlay && !overlay.classList.contains('hidden')) return false;
  if (!$('title').classList.contains('hidden')) return false;
  if (!$('intro').classList.contains('hidden')) return false;
  const atelier = $('atelier');
  if (atelier && !atelier.classList.contains('hidden')) return false;
  return true;
}
function bootInput() {
  const party = $('party');
  const onParty = (e) => {
    e.stopPropagation();
    if (e.type === 'touchstart' && e.cancelable) e.preventDefault();
    const card = e.target && e.target.closest ? e.target.closest('.pf') : null;
    if (!card || !canLeadNow()) return;
    const id = card.dataset.id;
    const hero = id && sim.heroes.find((h) => h.id === id);
    if (!hero || hero.down || hero.leader) return;
    combat.setLeader(id);
    drawHUD();
  };
  party.addEventListener('pointerdown', onParty, true);
  party.addEventListener('touchstart', onParty, { capture: true, passive: false });
  addEventListener('keydown', (e) => {
    if (!started) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    unlock();
    if (k === 'tab') {
      e.preventDefault();
      if (e.repeat || !canLeadNow() || typingTarget(e)) return;
      combat.cycleLeader();
      drawHUD();
      return;
    }
    if (e.repeat) return;
    if (k === 'escape') {
      if (panel) closePanel();
      else if (!$('overlay').classList.contains('hidden') && !ending) { $('overlay').classList.add('hidden'); sim.hold = false; }
      else if (run && !ending) showPause();
      return;
    }
    if (panel || ending || cine) return;
    if (k === '1') combat.cast(0);
    else if (k === '2') combat.cast(1);
    else if (k === 'q') combat.draught();
    else if (k === 'f') { const t = nearestFoe(); if (t) { sim.focus = t; sim.coachMark = (sim.coachMark | 0) + 1; } }
    else if (k === 'e') interact();
    else if (k === 'm') { save.settings.mute = !save.settings.mute; audioSettings(save.settings); writeSave(); }
  });
  addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  renderer.domElement.addEventListener('wheel', (e) => {
    camDist = Math.max(8.5, Math.min(20, camDist + Math.sign(e.deltaY) * 0.8));
  }, { passive: true });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (!started || panel || ending) return;
    unlock();
    if (IS_TOUCH && e.clientX < innerWidth * 0.46) {
      joy.on = true; joy.id = e.pointerId; joy.dx = 0; joy.dy = 0;
      $('joy').style.left = Math.max(16, e.clientX - 64) + 'px';
      $('joy').style.top = Math.max(16, e.clientY - 64) + 'px';
      $('joy').style.bottom = 'auto';
      return;
    }
    const foe = combat.focusAt(e.clientX, e.clientY, (pos, y) => project(pos, y));
    if (foe) { sim.focus = foe; sim.coachMark = (sim.coachMark | 0) + 1; combat.leader().dest = null; return; }
    const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(ground, hit)) {
      sim.focus = null;
      const L = combat.leader();
      if (L) L.dest = hit.clone();
    }
  });
  addEventListener('pointermove', (e) => {
    if (!joy.on || e.pointerId !== joy.id) return;
    let dx = e.clientX - ($('joy').offsetLeft + 64);
    let dy = e.clientY - ($('joy').offsetTop + 64);
    const d = Math.hypot(dx, dy);
    const m = 50;
    if (d > m) { dx *= m / d; dy *= m / d; }
    joy.dx = dx / m; joy.dy = dy / m;
    $('joyknob').style.transform = `translate(${dx}px,${dy}px)`;
  });
  const endJoy = (e) => {
    if (!joy.on || e.pointerId !== joy.id) return;
    joy.on = false; joy.dx = 0; joy.dy = 0;
    $('joyknob').style.transform = '';
    $('joy').style.left = '';
    $('joy').style.top = '';
    $('joy').style.bottom = '';
  };
  addEventListener('pointerup', endJoy);
  addEventListener('pointercancel', endJoy);
  $('interact').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); interact(); });
  $('btn-pause').onclick = () => { if (run && !ending) showPause(); else if (sim.mode === 'hub') showHubMenu(); };
  $('btn-mute').onclick = () => { save.settings.mute = !save.settings.mute; audioSettings(save.settings); writeSave(); };
  $('pclose').onclick = closePanel;
}
function showHubMenu() {
  sim.hold = true;
  const s = save.settings;
  $('overlay').classList.remove('hidden');
  $('overlay').innerHTML = `<div class="tbox"><div class="eyebrow">Beacon</div><div class="logo" style="font-size:36px">A moment</div>
    <input id="vol" class="slider" type="range" min="0" max="100" value="${Math.round(s.volume * 100)}">
    <div class="btnrow">
      <button class="pbtn" id="p-mute">${s.mute ? 'Unmute' : 'Mute'}</button>
      <button class="pbtn" id="p-q">Graphics: ${s.quality}</button>
      <button class="pbtn" id="p-style">Style shop</button>
      <button class="pbtn" id="p-season">Season</button>
      <button class="pbtn go" id="p-go">Close</button>
    </div></div>`;
  $('vol').oninput = (e) => { save.settings.volume = e.target.value / 100; audioSettings(save.settings); writeSave(); };
  $('p-mute').onclick = () => { save.settings.mute = !save.settings.mute; audioSettings(save.settings); showHubMenu(); };
  $('p-q').onclick = () => {
    const order = ['auto', 'low', 'medium', 'high'];
    save.settings.quality = order[(order.indexOf(save.settings.quality) + 1) % 4];
    if (save.settings.quality === 'auto') tier = detectTier();
    applyTier(effTier());
    showHubMenu();
  };
  $('p-go').onclick = () => { $('overlay').classList.add('hidden'); sim.hold = false; };
  $('p-style').onclick = () => openAtelier('shop');
  $('p-season').onclick = () => openAtelier('season');
}
function paintPurse() {
  const el = $('menupurse');
  if (el) el.textContent = Style.purseLine();
}
function openAtelier(which) {
  if (sim) sim.hold = true;
  Style.open(which);
}
function closeAtelier() {
  paintPurse();
  if (combat) combat.refreshLooks();
  const titleOn = !$('title').classList.contains('hidden');
  const introOn = !$('intro').classList.contains('hidden');
  if (titleOn || introOn || !sim) return;
  if (!panel && $('overlay').classList.contains('hidden') && !ending && !cine) sim.hold = false;
}

function showIntro(done) {
  introPage = 0;
  $('title').classList.add('hidden');
  $('intro').classList.remove('hidden');
  const paint = () => { $('introtext').textContent = INTRO[introPage]; $('intro-kicker').textContent = 'Page ' + (introPage + 1) + ' of ' + INTRO.length; };
  paint();
  $('intro-next').onclick = () => {
    introPage++;
    if (introPage >= INTRO.length) { $('intro').classList.add('hidden'); save.intro = true; writeSave(); done(); }
    else paint();
  };
  $('intro-skip').onclick = () => { $('intro').classList.add('hidden'); save.intro = true; writeSave(); done(); };
}

function bootUI() {
  $('howto').innerHTML = howText();
  $('credits').innerHTML = creditsText();
  Style.mount({
    onChange() { paintPurse(); if (combat) combat.refreshLooks(); },
    onClose: closeAtelier,
  });
  Shop.installFourfoldListener(window, null, () => {
    paintPurse();
    if (combat) combat.refreshLooks();
    Style.refresh();
  });
  paintPurse();
  $('btn-style').onclick = () => { unlock(); openAtelier('shop'); };
  $('btn-season').onclick = () => { unlock(); openAtelier('season'); };
  $('btn-how').onclick = () => { $('howto').classList.toggle('hidden'); $('credits').classList.add('hidden'); };
  $('btn-replay').onclick = () => {
    unlock();
    coachReplay = true;
    save = loadSave() || freshSave();
    try { Shop.migrateFromVault(save); } catch (e) { /* cosmetic purse only */ }
    writeSave();
    paintPurse();
    $('title').classList.add('hidden');
    $('intro').classList.add('hidden');
    $('howto').classList.add('hidden');
    $('credits').classList.add('hidden');
    $('hud').classList.remove('hidden');
    combat.spawnParty(save, 0.8, 5.2);
    startRun('endless');
  };
  $('btn-credits').onclick = () => { $('credits').classList.toggle('hidden'); $('howto').classList.add('hidden'); };
  const challengeGo = $('challenge-go');
  if (challengeGo) challengeGo.onclick = () => {
    unlock();
    const launch = readLaunch(location.search, londonDate(), board.lists(), AVATARS);
    if (!launch || launch.status !== 'live') { paintChallenge(); return; }
    beginChallenge(launch.date);
  };
  $('btn-new').onclick = () => {
    unlock();
    if (loadSave() && !confirm('Begin again? The squad, shards and gear on this device will be cleared.')) return;
    save = freshSave();
    writeSave();
    showIntro(() => fade(enterHub));
  };
  $('btn-continue').onclick = () => {
    unlock();
    $('title').classList.add('hidden');
    save = loadSave() || freshSave();
    try { Shop.migrateFromVault(save); } catch (e) { /* cosmetic purse only */ }
    paintPurse();
    if (!save.intro) showIntro(() => fade(enterHub));
    else fade(enterHub);
  };
}

async function boot() {
  tier = detectTier();
  applyTier(effTier());
  try {
    const loaded = await loadAssets((f) => { $('loadfill').style.width = (f * 70) + '%'; $('loadnote').textContent = 'Carrying the kits… ' + Math.round(f * 100) + '%'; });
    G = loaded.G;
    $('loadnote').textContent = 'Lighting the vault…';
    combat = createCombat(scene, G, loaded.SkeletonUtils);
    sim = combat.sim;
    sim.styleOf = () => Shop.present();
    hub = buildHub(G);
    scene.add(hub.group);
    $('loadfill').style.width = '88%';
    preloadMusic();
    await loadSfx();
    $('loadfill').style.width = '100%';
    audioSettings(save.settings);
    setMood('menu');
    board.loadWords().then(() => {
      if (!nick) { nick = nicknameFromLists(board.lists(), ''); writeNick(nick); }
      paintChallenge();
    });
    $('loadbar').classList.add('hidden');
    $('tbuttons').classList.remove('hidden');
    coach = createCoach({
      touch: IS_TOUCH,
      onCalm(on) { if (sim) sim.coachCalm = !!on; },
      onAdvance() { snd.click(); },
      onSkip() { snd.click(); },
      project(x, y, z) { return project({ x, z }, y); },
    });
    paintChallenge();
    try { Shop.migrateFromVault(save); } catch (e) { /* leaves the vault save untouched */ }
    if (loadSave()) $('btn-continue').classList.remove('hidden');
    bootUI();
    const hash = location.hash || '';
    if (hash.indexOf('season') >= 0) openAtelier('season');
    else if (hash.indexOf('shop') >= 0) openAtelier('shop');
    bootInput();
    started = true;
    window.VAEL = {
      get sim() { return sim; },
      get save() { return save; },
      get run() { return run; },
      smash: () => combat.smash(),
      setLeader: (id) => combat.setLeader(id),
      cycleLeader: () => combat.cycleLeader(),
      harm: (id, raw) => combat.harm(id, raw),
      win: () => beginWin(),
      fail: () => beginFail(),
      startDaily: () => startRun('daily'),
      startEndless: () => startRun('endless'),
      skipCine: () => endCine(),
      tier: () => effTier(),
      setQuality: (q) => { save.settings.quality = q; applyTier(q === 'auto' ? tier : q); },
      enterHub,
      coach: {
        get running() { return !!(coach && coach.running); },
        get step() { return coach ? coach.step : ''; },
        hold: (i) => { if (coach) coach.hold(i); },
        begin: () => { if (coach) coach.begin(); },
      },
    };
  } catch (err) {
    $('loadnote').textContent = 'The beacon would not light. Refresh the page. ' + (err && err.message ? err.message : '');
    console.error(err);
  }
}
requestAnimationFrame(frame);
boot();
