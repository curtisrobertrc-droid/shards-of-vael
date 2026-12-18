// Shards of Vael: Vault Runners — original world data.
// Greenhollow, the Dawnward, the Thornkin and the Unlit King belong to Rob and his son.

export const GAME_TITLE = 'Shards of Vael';
export const GAME_SUB = 'Vault Runners';

export const RARITY = [
  { id: 'common', name: 'Ash', color: '#c8c2b4', worth: 1 },
  { id: 'rare', name: 'Bright', color: '#7ec8ff', worth: 4 },
  { id: 'epic', name: 'Lantern', color: '#e0a24a', worth: 12 },
];
export const SHARD_KEY = ['ash', 'bright', 'lantern'];

export const THEMES = {
  crypt: {
    id: 'crypt', name: 'Mill Crypt',
    fog: 0x5c6a78, fogNear: 26, fogFar: 78,
    hemi: 0xd5e2f0, ground: 0x6a6258, sun: 0xf4f7ff, sunI: 2.5, hemiI: 1.85,
    lamp: 0x8ec8ff, key: 0x6eb0ff, keyI: 34, rim: 0xb9d4ff,
    blurb: 'The old mill’s undercroft. The stones still smell of flour and bone.',
  },
  thorn: {
    id: 'thorn', name: 'Thornwood Underworks',
    fog: 0x4e6244, fogNear: 26, fogFar: 76,
    hemi: 0xd5e6b0, ground: 0x5a5038, sun: 0xfff0c8, sunI: 2.45, hemiI: 1.8,
    lamp: 0xb6e86a, key: 0x8adf40, keyI: 32, rim: 0xd4f0a0,
    blurb: 'Roots have split the vault. Grubb’s people cached stolen light down here.',
  },
  ash: {
    id: 'ash', name: 'Ash Cellar',
    fog: 0x7a5844, fogNear: 24, fogFar: 72,
    hemi: 0xffd0b0, ground: 0x6a4830, sun: 0xffe0c0, sunI: 2.3, hemiI: 1.7,
    lamp: 0xff8a3a, key: 0xff5a18, keyI: 36, rim: 0xffc090,
    blurb: 'Grey ash drifts like snow. Something below the mill is still grinding.',
  },
  shrine: {
    id: 'shrine', name: 'Bramble Catacomb',
    fog: 0x5a486c, fogNear: 24, fogFar: 74,
    hemi: 0xe4d4f4, ground: 0x4a3858, sun: 0xf0e4ff, sunI: 2.35, hemiI: 1.75,
    lamp: 0xd090ff, key: 0xb060ff, keyI: 34, rim: 0xe0c0ff,
    blurb: 'Old Mother Bramble’s candles burned here before the shrine went dark.',
  },
};

export const HEROES = {
  warden: {
    id: 'warden', name: 'The Warden', role: 'Tank',
    model: 'chars/character-knight', tint: 0x9eb4c8, scale: 1.08, gear: 'both', cape: 0x16324f, wide: 0.78,
    blurb: 'The sellsword Edda hired at the beacon. Stands in front. Does not step aside.',
    hp: 240, dmg: 16, speed: 5.1, range: 2.15, armor: 16, atk: 1.05, crit: 6,
    skills: ['bash', 'bulwark'], recruit: 0,
  },
  edda: {
    id: 'edda', name: 'Edda Thorne', role: 'Melee',
    model: 'chars/character-soldier', tint: 0xf09080, scale: 1, gear: 'sword', cape: 0x9a1c14, wide: 0.5,
    blurb: 'Captain of the Dawnward in Greenhollow. She counts who is left every night.',
    hp: 165, dmg: 20, speed: 5.7, range: 2.05, armor: 8, atk: 0.92, crit: 10,
    skills: ['cleave', 'charge'], recruit: 0,
  },
  pip: {
    id: 'pip', name: 'Pip Wickerly', role: 'Ranged',
    model: 'chars/character-male-c', tint: 0xf0c868, scale: 0.74, gear: 'none', cape: 0x2c6a34, wide: 0.34,
    blurb: 'Lamplighter. Throws the oil he was saving for the beacon, and apologises after.',
    hp: 120, dmg: 17, speed: 5.5, range: 8.2, armor: 3, atk: 1.0, crit: 8,
    skills: ['flask', 'flare'], recruit: 0,
  },
  caldus: {
    id: 'caldus', name: 'Sir Caldus', role: 'Bruiser',
    model: 'chars/character-knight', tint: 0xf6e0a8, scale: 1.12, gear: 'both', cape: 0xd4a84a, wide: 0.66,
    blurb: 'Knight of the Dawnward. He wants every shard locked up. He will break a door to do it.',
    hp: 200, dmg: 26, speed: 5.0, range: 2.25, armor: 12, atk: 1.15, crit: 12,
    skills: ['oath', 'judgment'], recruit: 80,
  },
  marla: {
    id: 'marla', name: 'Marla Reed', role: 'Healer',
    model: 'chars/character-female-b', tint: 0xb4e090, scale: 0.98, gear: 'none', cape: 0x2a6a34, wide: 0.52,
    blurb: 'Farmer at Millbrook. She knows which moss keeps a heart going. She knew the husks by name.',
    hp: 135, dmg: 10, speed: 5.3, range: 7.2, armor: 4, atk: 1.1, crit: 4,
    skills: ['poultice', 'moss'], recruit: 80,
  },
  ness: {
    id: 'ness', name: 'Ness Bramble', role: 'Mage',
    model: 'chars/character-female-b', tint: 0xe0b8ff, scale: 1.04, gear: 'none', cape: 0x6a28a8, wide: 0.32,
    blurb: 'Old Mother Bramble’s envoy. She throws stolen shard-light, and the crows come when she asks.',
    hp: 110, dmg: 26, speed: 5.2, range: 9.2, armor: 2, atk: 1.05, crit: 14,
    skills: ['bolt', 'crowfall'], recruit: 110,
  },
};

export const HERO_ORDER = ['warden', 'edda', 'pip', 'caldus', 'marla', 'ness'];

export const SKILLS = {
  bash: { id: 'bash', name: 'Shield Bash', icon: '🛡️', cd: 6, range: 2.5, desc: 'Slam the shield. Heavy damage and a short stun.' },
  bulwark: { id: 'bulwark', name: 'Bulwark', icon: '🔰', cd: 14, range: 0, desc: 'A dome of lantern-steel. Nearby guardians take much less damage for a few seconds.' },
  cleave: { id: 'cleave', name: 'Cleave', icon: '🌀', cd: 7, range: 3.3, desc: 'A full spin. Hits everyone close.' },
  charge: { id: 'charge', name: 'Rallying Charge', icon: '💨', cd: 11, range: 12, desc: 'Rush a foe and stun it. Too close, and there is nowhere to run.' },
  oath: { id: 'oath', name: 'Oath Strike', icon: '⚔️', cd: 8, range: 2.7, desc: 'A slow, brutal cut that cracks the floor around the target.' },
  judgment: { id: 'judgment', name: 'Judgment', icon: '☀️', cd: 12, range: 10, desc: 'Mark a foe. It takes more from every hit for a short while.' },
  flask: { id: 'flask', name: 'Oil Flask', icon: '🫙', cd: 7, range: 11, desc: 'A lob of Shardlamp oil. The pool keeps burning.' },
  flare: { id: 'flare', name: 'Beacon Flare', icon: '🔆', cd: 15, range: 0, desc: 'The squad hits harder for a few seconds. Pip says the beacon can spare it.' },
  poultice: { id: 'poultice', name: 'Field Poultice', icon: '💚', cd: 8, range: 9, desc: 'A quick bind for the guardian who needs it most.' },
  moss: { id: 'moss', name: 'Grave Moss', icon: '🌿', cd: 15, range: 0, desc: 'A slow mend on every living guardian.' },
  bolt: { id: 'bolt', name: 'Shard Bolt', icon: '✦', cd: 4.5, range: 12, desc: 'A fast splinter of stolen moonlight.' },
  crowfall: { id: 'crowfall', name: 'Crowfall', icon: '🐦', cd: 12, range: 11, desc: 'Crows drop on a circle. Step out, or don’t be there.' },
};

export const FOES = {
  husk: { id: 'husk', name: 'Hollow Husk', model: 'chars/character-zombie', hp: 70, dmg: 8, speed: 2.5, range: 1.7, armor: 0, scale: 1, xp: 1, tint: 0x9aa095, eyes: 0xd02010 },
  skeleton: { id: 'skeleton', name: 'Restless Bones', model: 'grave/character-skeleton', hp: 90, dmg: 11, speed: 3.15, range: 1.75, armor: 2, scale: 1, tint: 0xc8c0b0, eyes: 0x60c0ff },
  bandit: { id: 'bandit', name: 'Thornwood Bandit', model: 'chars/character-raider', hp: 110, dmg: 12, speed: 3.4, range: 1.8, armor: 2, scale: 1, tint: 0xb09080, eyes: 0xffe0a0 },
  shade: { id: 'shade', name: 'Shrine Shade', model: 'grave/character-ghost', hp: 80, dmg: 10, speed: 3.1, range: 7.4, armor: 0, scale: 1, tint: 0x0, eyes: 0xc9a0ff, ghost: true, ranged: true },
  brute: { id: 'brute', name: 'Ashen Brute', model: 'dun/character-orc', hp: 280, dmg: 16, speed: 2.7, range: 2.1, armor: 6, scale: 1.28, tint: 0x8a8078, eyes: 0xff4010, elite: true, slam: { every: 7, radius: 3.1, dmg: 22, windup: 1.15 } },
  grubb: { id: 'grubb', name: 'Grubb the Pilferer', model: 'chars/character-raider', hp: 360, dmg: 14, speed: 3.2, range: 1.9, armor: 4, scale: 1.2, tint: 0x8a4038, eyes: 0xffd0a0, elite: true, title: 'Fence of Stolen Shards', slam: { every: 8, radius: 3.3, dmg: 20, windup: 1.2 } },
};

export const BOSSES = {
  wraith: {
    id: 'wraith', name: 'The Shrine Wraith', title: 'Hunger of the Broken Shrine',
    model: 'grave/character-ghost', hp: 980, dmg: 16, speed: 3.0, range: 2.3, armor: 4, scale: 1.85,
    tint: 0x5b2a9a, eyes: 0xd090ff, ghost: true, theme: 'shrine',
    rain: { every: 6.5, radius: 2.35, dmg: 18, windup: 1.35 },
  },
  grinder: {
    id: 'grinder', name: 'The Bone Grinder', title: 'Keeper of the Lower Stones',
    model: 'grave/character-skeleton', hp: 1200, dmg: 18, speed: 2.8, range: 2.2, armor: 8, scale: 1.7,
    tint: 0xf0e4c8, eyes: 0xff8a30, theme: 'crypt',
    slam: { every: 7, radius: 3.4, dmg: 24, windup: 1.25 },
    summon: { at: 0.6, type: 'skeleton', n: 2, text: 'The Bone Grinder rattles, and the crypt guards rise.' },
  },
  matron: {
    id: 'matron', name: 'The Ash Matron', title: 'She Who Sifts the Ash',
    model: 'grave/character-ghost', hp: 1100, dmg: 15, speed: 3.05, range: 2.4, armor: 3, scale: 1.8,
    tint: 0x3a2418, eyes: 0xff5a10, ghost: true, theme: 'ash',
    rain: { every: 5.8, radius: 2.5, dmg: 16, windup: 1.2, pools: true },
  },
  grey: {
    id: 'grey', name: 'The Grey Warden', title: 'Masked Commander of the Hollow Court',
    model: 'chars/character-knight', hp: 1400, dmg: 20, speed: 3.3, range: 2.15, armor: 10, scale: 1.55,
    tint: 0x4a4a52, eyes: 0xff2a10, gear: true, theme: 'crypt',
    slam: { every: 8, radius: 3.5, dmg: 26, windup: 1.15 },
    enrage: 0.32,
  },
};
export const BOSS_ORDER = ['wraith', 'grinder', 'matron', 'grey'];

export const GEAR = [
  { id: 'sword1', slot: 'weapon', rarity: 0, name: 'Militia Blade', dmg: 4, cost: 28 },
  { id: 'sword2', slot: 'weapon', rarity: 1, name: 'Thornwood Reaver', dmg: 8, cost: 72 },
  { id: 'sword3', slot: 'weapon', rarity: 2, name: 'Ashen Oathblade', dmg: 14, cost: 150 },
  { id: 'ward1', slot: 'ward', rarity: 0, name: 'Padded Tunic', hp: 24, armor: 2, cost: 28 },
  { id: 'ward2', slot: 'ward', rarity: 1, name: 'Dawnward Hauberk', hp: 50, armor: 6, cost: 76 },
  { id: 'ward3', slot: 'ward', rarity: 2, name: 'Lantern-Warden’s Aegis', hp: 90, armor: 10, cost: 160 },
  { id: 'trink1', slot: 'trinket', rarity: 0, name: 'Pip’s Lucky Wick', haste: 0.08, cost: 26 },
  { id: 'trink2', slot: 'trinket', rarity: 1, name: 'Bramble’s Heartseed', heal: 0.22, crit: 4, cost: 80 },
  { id: 'trink3', slot: 'trinket', rarity: 2, name: 'Signet of the Dawnward', crit: 8, dmg: 4, cost: 155 },
];

export const LEVEL_CAP = 8;
export function levelCost(lv) { return [0, 26, 44, 70, 105, 150, 210, 280][lv] || 9999; }

export const INTRO = [
  'The Lantern moon cracked over Greenhollow Vale. Shards of its light fell in the fields, the graves, and the throat of the old mill. The dead stood up to gather what the living had dropped.',
  'Captain Edda Thorne hired a Warden, because a hired shield does not have family here to lose. Pip Wickerly keeps the village beacon fed. Sir Caldus says every shard belongs to the Dawnward. Old Mother Bramble says the trees lit them first.',
  'Under the Mill of Ashes the ground has opened into a vault. Until London’s dawn it is the same vault for everyone. Then it changes. Take your guardians. Bring the shards home. Somewhere past the ash, a crown with no light in it is counting.',
];

export const BARKS = {
  edda: [
    'Keep your shield up and your eyes on the door. The Hollow is patient. We cannot afford to be.',
    'Four of you through that gate is a war party. Three is a hope. Do not go in with one.',
    'I have buried better fighters than this squad. Try not to join them.',
  ],
  pip: [
    'Draughts, oil, blades. Shards first. The dead do not pay their debts.',
    'The beacon is drinking itself thin. If you find oil in there, I will pretend I am not jealous.',
    'Bright shards spend better than ash. I did not make the rules. The moon did.',
  ],
  marla: [
    'Those husks were my farmhands. If you see Tom or Jory down there, make it quick.',
    'Grave moss in the poultice. It smells like the elm after rain. It works.',
  ],
  caldus: [
    'The Dawnward held this land when your grandfather was a child. The vault does not change that.',
    'Sentiment is how towns fall. A closed door is how they last.',
  ],
  ness: [
    'Grandmother sent me because the crows will not fly under the mill. I will.',
    'That wraith was a shrine-keeper once. Do not let it tell you otherwise.',
  ],
};

export const SLOTS = [
  { id: 'weapon', name: 'Weapon' },
  { id: 'ward', name: 'Ward' },
  { id: 'trinket', name: 'Trinket' },
];

export function walletValue(shards) {
  return (shards.ash | 0) + (shards.bright | 0) * 4 + (shards.lantern | 0) * 12;
}

export function spendShards(shards, cost) {
  if (walletValue(shards) < cost) return false;
  const worth = { ash: 1, bright: 4, lantern: 12 };
  let left = cost;
  for (const k of ['ash', 'bright', 'lantern']) {
    const w = worth[k];
    const use = Math.min(shards[k], Math.floor(left / w));
    shards[k] -= use;
    left -= use * w;
  }
  if (left > 0) {
    for (const k of ['bright', 'lantern']) {
      const w = worth[k];
      if (shards[k] > 0 && w >= left) {
        shards[k] -= 1;
        shards.ash += w - left;
        left = 0;
        break;
      }
    }
  }
  return left === 0;
}

const GEAR_STATS = ['dmg', 'hp', 'armor', 'crit', 'haste', 'heal'];

export function statLine(gear) {
  if (!gear) return '';
  return GEAR_STATS.filter((k) => gear[k]).map((k) => `+${gear[k]} ${k}`).join(', ');
}

// Half the shop price, rounded down, and never less than one ash shard.
export function salvageValue(gear) {
  return Math.max(1, Math.floor((gear.cost || 0) * 0.5));
}

function isAshGear(gear) {
  return !!gear && gear.rarity === 0;
}

export function sellStashItem(save, index) {
  const stash = save && save.stash;
  if (!stash || !Number.isInteger(index) || index < 0 || index >= stash.length) return 0;
  const [gear] = stash.splice(index, 1);
  const gain = salvageValue(gear);
  if (!save.shards) save.shards = { ash: 0, bright: 0, lantern: 0 };
  save.shards.ash = (save.shards.ash | 0) + gain;
  return gain;
}

export function sellAshSpares(save) {
  const stash = (save && save.stash) || [];
  let gain = 0;
  const keep = [];
  for (const gear of stash) {
    if (isAshGear(gear)) gain += salvageValue(gear);
    else keep.push(gear);
  }
  save.stash = keep;
  if (!gain) return 0;
  if (!save.shards) save.shards = { ash: 0, bright: 0, lantern: 0 };
  save.shards.ash = (save.shards.ash | 0) + gain;
  return gain;
}

export function equipStashItem(save, index, heroId) {
  const stash = save && save.stash;
  if (!stash || !Number.isInteger(index) || index < 0 || index >= stash.length) return null;
  const gear = stash[index];
  const rec = save.roster && save.roster[heroId];
  if (!gear || !gear.slot || !rec) return null;
  if (!rec.gear) rec.gear = {};
  const prev = rec.gear[gear.slot] || null;
  rec.gear[gear.slot] = gear;
  stash.splice(index, 1);
  if (prev) stash.push(prev);
  return { equipped: gear, returned: prev };
}

function compareMark(incoming, equipped) {
  let better = 0;
  let worse = 0;
  for (const k of GEAR_STATS) {
    const d = (incoming[k] || 0) - (equipped[k] || 0);
    if (d > 1e-9) better++;
    else if (d < -1e-9) worse++;
  }
  if (better && !worse) return 'upgrade';
  if (worse && !better) return 'downgrade';
  return 'sidegrade';
}

export function slotCompare(incoming, equipped) {
  const next = statLine(incoming);
  if (!equipped) return { mark: 'upgrade', line: `Empty → ${next}` };
  const cur = statLine(equipped);
  const line = `${equipped.name}${cur ? ` (${cur})` : ''} → ${next}`;
  return { mark: compareMark(incoming, equipped), line };
}

export function heroStats(def, lv, gear) {
  const g = gear || {};
  let hp = def.hp * (1 + (lv - 1) * 0.09);
  let dmg = def.dmg * (1 + (lv - 1) * 0.07);
  let armor = def.armor;
  let crit = def.crit;
  let haste = 0;
  let heal = 1;
  for (const slot of ['weapon', 'ward', 'trinket']) {
    const it = g[slot];
    if (!it) continue;
    dmg += it.dmg || 0;
    hp += it.hp || 0;
    armor += it.armor || 0;
    crit += it.crit || 0;
    haste += it.haste || 0;
    heal += it.heal || 0;
  }
  return {
    maxHp: Math.round(hp), dmg, armor, crit, haste, heal,
    speed: def.speed * (1 + haste * 0.25),
    atk: def.atk / (1 + haste),
    range: def.range,
  };
}

export function londonDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function hashSeed(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// The daily vault for a London date. A challenge for that day uses this same seed.
export function dailyVaultSeed(date) {
  return hashSeed('vael-vault-' + date);
}

export function mulberry(a) {
  let s = a >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PACKS = {
  crypt: ['husk', 'skeleton', 'skeleton'],
  thorn: ['bandit', 'bandit', 'husk'],
  ash: ['husk', 'brute', 'skeleton'],
  shrine: ['shade', 'shade', 'husk'],
};

export function makeRooms(seed, count, startIndex = 0, startX = null) {
  const rng = mulberry((seed ^ Math.imul(startIndex + 1, 997)) >>> 0);
  const themeIds = ['crypt', 'thorn', 'ash', 'shrine'];
  // rotate the theme order by seed so the day changes, then walk it
  const rot = seed % 4;
  const order = themeIds.slice(rot).concat(themeIds.slice(0, rot));
  const rooms = [];
  let x = startX == null ? 420 : startX;
  for (let n = 0; n < count; n++) {
    const index = startIndex + n;
    const cycle = index % 9;
    let kind = 'fight';
    if (cycle === 2) kind = 'cache';
    else if (cycle === 3 || cycle === 7) kind = 'elite';
    else if (cycle === 4) kind = 'rest';
    else if (cycle === 5) kind = 'swarm';
    else if (cycle === 8) kind = 'boss';
    const theme = kind === 'boss' ? BOSSES[BOSS_ORDER[(seed + Math.floor(index / 9)) % 4]].theme : order[index % 4];
    const boss = kind === 'boss' ? BOSS_ORDER[(seed + Math.floor(index / 9)) % 4] : null;
    const big = kind === 'boss' || kind === 'swarm';
    const w = kind === 'rest' ? 14 : big ? 22 : 18;
    const d = kind === 'rest' ? 12 : big ? 16 : 14;
    const room = {
      index, kind, theme, boss, name: kind === 'boss' ? BOSSES[boss].name : THEMES[theme].name,
      x0: x, z0: -d / 2, x1: x + w, z1: d / 2, w, d,
      elite: null, pack: [],
    };
    if (kind === 'elite') room.elite = rng() < 0.45 ? 'grubb' : 'brute';
    if (kind !== 'rest' && kind !== 'boss') {
      const table = PACKS[theme];
      const nFoe = kind === 'swarm' ? 6 : kind === 'elite' ? 3 : kind === 'cache' ? 3 : 4;
      for (let i = 0; i < nFoe; i++) {
        const id = kind === 'elite' && i === 0 ? room.elite : table[Math.floor(rng() * table.length)];
        const px = x + 5 + rng() * (w - 8);
        const pz = -d / 2 + 2.4 + rng() * (d - 4.8);
        room.pack.push({ id, x: px, z: pz });
      }
    }
    if (kind === 'boss') {
      room.pack.push({ id: boss, boss: true, x: x + w * 0.68, z: 0 });
    }
    rooms.push(room);
    x = room.x1 + 8;
  }
  return rooms;
}

export function vaultScore(run) {
  if (!run) return 0;
  const chambers = run.chambers | 0;
  const bosses = run.bosses | 0;
  const kills = run.kills | 0;
  const shards = walletValue(run.shards);
  const sec = Math.floor((run.ms || 0) / 1000);
  const timeBonus = run.won && run.mode === 'daily' ? Math.max(0, 780 - sec) : 0;
  const endless = run.mode === 'endless' ? chambers * 35 + bosses * 200 : 0;
  const n = chambers * 120 + bosses * 700 + kills * 8 + shards * 3 + timeBonus + endless;
  return Math.max(0, Math.min(99999999, n | 0));
}
