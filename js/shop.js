/* Shards of Vael — Style shop, Gleams, and the free season pass.
   Visual only. Nothing here changes a guardian's health, damage, or gear.
   Gleams are earned in the vault. They are not the ash, bright, and lantern
   shards Pip spends on steel, and they are not for sale.
   Nothing is a random draw: every price and every tier reward is fixed before you choose.
   The featured row is the same for every squad on a London date.
   Legendaries are sold only in that row.
   Saves: vael.gleams.v1, vael.shop.v1, vael.season.v1.
   vael.fourfold.v1 is the Played-all-4 badge. Ordinary play never writes it.
   A parent frame may post { type: 'arcade-fourfold', value: true }. That sets
   the flag to "1" and refreshes the shop. This file never sends data out. */

const GLEAM_KEY = 'vael.gleams.v1';
const SHOP_KEY = 'vael.shop.v1';
const SEASON_KEY = 'vael.season.v1';
const FOURFOLD_KEY = 'vael.fourfold.v1';
const VAULT_KEY = 'vael_vault_v1';
const CURRENCY = 'Gleams';

const RAR = {
  common: { n: 'Common', c: '#d9d0c0', p: 400 },
  rare: { n: 'Rare', c: '#8fd0ff', p: 1200 },
  epic: { n: 'Epic', c: '#d7a0ff', p: 3500 },
  legendary: { n: 'Legendary', c: '#e2b15a', p: 9000 },
};
const TIERS = 24;
const XP_TIER = 120;
const DAILY_N = 4;
const DAILY_OFF = 0.25;
const GRANT_CLEAR = 80;
const GRANT_STAR = 45;
const GRANT_DAILY_CLEAR = 100;
const GRANT_DAILY_STAR = 40;
const XP_STAR = 40;
const XP_DAILY_CLEAR = 60;
const XP_DAILY_STAR = 20;
const XP_STREAK = 25;
const STREAK_PAY = [
  { n: 3, gleams: 120 },
  { n: 7, gleams: 200 },
  { n: 14, gleams: 320 },
  { n: 30, gleams: 500 },
];
const SCORE_MILESTONES = [
  { at: 1000, gleams: 70 },
  { at: 2500, gleams: 110 },
  { at: 5000, gleams: 160 },
  { at: 9000, gleams: 240 },
  { at: 15000, gleams: 360 },
];
const CATS = {
  armour: { n: 'Armour' },
  trail: { n: 'Trail' },
  crest: { n: 'Crest' },
  frame: { n: 'Frame' },
};
const SLOTS = ['armour', 'trail', 'crest', 'frame'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function armour(id, name, r, tint, cape, blurb, extra) {
  return Object.assign({ id, cat: 'armour', name, r, tint, cape, blurb }, extra || {});
}
function trail(id, name, r, color, style, blurb, extra) {
  return Object.assign({ id, cat: 'trail', name, r, color, style, blurb }, extra || {});
}
function crest(id, name, r, style, blurb, extra) {
  return Object.assign({ id, cat: 'crest', name, r, style, blurb }, extra || {});
}
function frame(id, name, r, style, blurb, extra) {
  return Object.assign({ id, cat: 'frame', name, r, style, blurb }, extra || {});
}

const CATALOG = [
  armour('ashmail', 'Ashen Mail', 'common', 0xc8c4bc, 0x4a463e, 'Plate the colour of cold mill ash.'),
  armour('wickcloth', 'Wickcloth', 'common', 0xf0e2c4, 0x6a5030, 'Beacon-cloth, cut for a squad.'),
  armour('thornhide', 'Thorn Hide', 'rare', 0xc47868, 0x5a1820, 'Hide dyed in the Thornwood.'),
  armour('dawnsteel', 'Dawnward Steel', 'rare', 0xd8e4f0, 0x1a3050, 'The steel Edda issues, polished.'),
  armour('brambledye', 'Bramble Dye', 'epic', 0xd0b0e8, 0x4a2068, 'Old Mother Bramble’s violet, on the mail.'),
  armour('lanternmail', 'Lantern Mail', 'epic', 0xffe0a0, 0x8a4010, 'Oil-light caught in the plates.'),
  armour('crownglass', 'Crown Glass', 'legendary', 0xfff2c8, 0xc4842a, 'A glaze like the broken moon, and nothing under it changes.'),
  armour('unlit', 'Unlit Plate', 'legendary', 0xb8a8d0, 0x1a1028, 'The colour of a crown with no light in it.'),

  trail('ashdrift', 'Ash Drift', 'common', 0xb8b0a4, 'dust', 'The blade leaves a little ash.'),
  trail('wicklight', 'Wicklight', 'common', 0xffe0a8, 'wick', 'A wick that follows the swing.'),
  trail('thornspark', 'Thorn Sparks', 'rare', 0xff6070, 'sparks', 'Sparks, as if the edge had caught the wood.'),
  trail('brightwake', 'Bright Wake', 'rare', 0x80d4ff, 'glass', 'Bright shards, too small to spend.'),
  trail('oilfire', 'Oilfire', 'epic', 0xffa040, 'fire', 'Pip’s oil, spent on the air behind the sword.'),
  trail('crowfeather', 'Crowfeather', 'epic', 0xc8a0e8, 'feather', 'Ness’s crows, reduced to a wake.'),
  trail('lanternwake', 'Lantern Wake', 'legendary', 0xfff0c0, 'lantern', 'The beacon, walking a step behind.'),
  trail('mooncrack', 'Mooncrack', 'legendary', 0xe8f4ff, 'crack', 'A crack of the Lantern moon, along the cut.'),

  crest('millmark', 'Mill Mark', 'common', 'mill', 'The mill wheel, small enough for a pauldron.'),
  crest('thornbrand', 'Thorn Brand', 'rare', 'thorn', 'The Thornwood, as a brand.'),
  crest('dawncrest', 'Dawnward Crest', 'epic', 'dawn', 'Edda’s crest. It does not make the shield thicker.'),
  crest('lanternsigil', 'Lantern Sigil', 'legendary', 'lantern', 'The beacon, drawn and not lit.'),

  frame('beaconarch', 'Beacon Arch', 'common', 'arch', 'The yard arch, around the portrait.'),
  frame('cryptiron', 'Crypt Iron', 'rare', 'iron', 'Iron from the Mill Crypt.'),
  frame('bramblefil', 'Bramble Filigree', 'epic', 'filigree', 'Bramble lace, around the name.'),
  frame('moonring', 'Moon Ring', 'legendary', 'ring', 'A ring of the cracked moon. The portrait only.'),

  armour('vigilsash', 'Vigil Sash', 'common', 0xd8d0c8, 0x3a342c, 'The first cloth of a new month.', { pass: 1 }),
  armour('choircoth', 'Choir Cloth', 'common', 0xc8d0dc, 0x2a3448, 'What the empty yard left on the line.', { pass: 2 }),
  armour('rosewatch', 'Rose Watch', 'common', 0xffc0c8, 0x6a2040, 'A dawn colour, not a wound.', { pass: 3 }),
  armour('ivymail', 'Ivy Mail', 'common', 0xc8e8c0, 0x1e4028, 'Ivy from the shrine stair.', { pass: 4 }),
  armour('oilcloth', 'Oilcloth', 'common', 0xffe0b0, 0x8a5010, 'Pip folded this small.', { pass: 5 }),
  armour('ashpall', 'Ash Pall', 'common', 0xb0c4c8, 0x243038, 'Cloth that has been under the mill.', { pass: 6 }),
  trail('candlewake', 'Candle Wake', 'rare', 0xffc878, 'wick', 'A candle that is not really there.', { pass: 7 }),
  trail('milldust', 'Mill Dust', 'rare', 0xd0c8b8, 'dust', 'Flour and bone, in the air.', { pass: 8 }),
  trail('thornpollen', 'Thorn Pollen', 'rare', 0xff88a0, 'sparks', 'The brand, ground fine.', { pass: 9 }),
  trail('brightripple', 'Bright Ripple', 'rare', 0x88e0ff, 'glass', 'One ripple of bright light.', { pass: 10 }),
  trail('bellecho', 'Bell Echo', 'rare', 0xf0e0a8, 'rings', 'The yard bell, heard in the swing.', { pass: 11 }),
  trail('saintbreath', 'Saint Breath', 'rare', 0xfff6e0, 'fire', 'Warm, and gone.', { pass: 12 }),
  crest('quietbrand', 'Quiet Brand', 'epic', 'thorn', 'A brand that does not burn.', { pass: 13 }),
  crest('moonwell', 'Moon Sigil', 'epic', 'well', 'The cracked moon, seen from the yard.', { pass: 14 }),
  crest('hourbell', 'Hour Bell', 'epic', 'bell', 'It marks the month, not the fight.', { pass: 15 }),
  crest('palecrest', 'Pale Crest', 'epic', 'saint', 'A crest lent for the month.', { pass: 16 }),
  crest('twinbrand', 'Twin Brand', 'epic', 'twin', 'Two marks. One squad.', { pass: 17 }),
  crest('crownshard', 'Crown Shard', 'epic', 'crown', 'A splinter. It spends as nothing.', { pass: 18 }),
  frame('asharch', 'Ash Arch', 'legendary', 'arch', 'An arch dusted with ash.', { pass: 19 }),
  frame('thornborder', 'Thorn Border', 'legendary', 'thorn', 'Thorns around the portrait, and nowhere else.', { pass: 20 }),
  frame('wellcircle', 'Well Circle', 'legendary', 'well', 'The moon, drawn as a frame.', { pass: 21 }),
  frame('spirepts', 'Spire Points', 'legendary', 'points', 'Four points, for four guardians.', { pass: 22 }),
  frame('bellwindow', 'Bell Window', 'legendary', 'bell', 'A window the bell once filled.', { pass: 23 }),
  frame('reliquary', 'Crown Reliquary', 'legendary', 'reliquary', 'The month’s last frame. The vault is the same.', { pass: 24 }),

  crest('fourfold', 'Fourfold Vigil', 'legendary', 'four', 'A mark for a squad that has walked all four games. It waits.', { badge: true }),
];

function memoryStore() {
  const m = {};
  return {
    getItem(k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
  };
}
function storeOf(storage) {
  if (storage) return storage;
  try {
    const k = '__vael_probe__';
    globalThis.localStorage.setItem(k, '1');
    globalThis.localStorage.removeItem(k);
    return globalThis.localStorage;
  } catch (e) {
    return memoryStore();
  }
}
function readJSON(storage, key) {
  try {
    const raw = storeOf(storage).getItem(key);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
    return d;
  } catch (e) {
    return null;
  }
}
function writeJSON(storage, key, data) {
  try { storeOf(storage).setItem(key, JSON.stringify(data)); } catch (e) { /* full or blocked */ }
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function londonStamp(now) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/London',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  });
  const o = { year: '1970', month: '01', day: '01', hour: '00', minute: '00', second: '00' };
  fmt.formatToParts(now instanceof Date ? now : new Date(now)).forEach((p) => {
    if (Object.prototype.hasOwnProperty.call(o, p.type)) o[p.type] = p.value;
  });
  if (o.hour === '24') o.hour = '00';
  return o;
}
function londonDate(now) {
  const o = londonStamp(now || new Date());
  return o.year + '-' + o.month + '-' + o.day;
}
function londonMonth(now) {
  const o = londonStamp(now || new Date());
  return o.year + '-' + o.month;
}
function monthName(key) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(key || ''));
  if (!m) return 'This month';
  return MONTHS[(+m[2] - 1)] + ' ' + m[1];
}
function daysLeft(now) {
  const o = londonStamp(now || new Date());
  const dim = new Date(Date.UTC(+o.year, +o.month, 0)).getUTCDate();
  return Math.max(0, dim - (+o.day));
}
function msUntilMidnight(now) {
  const o = londonStamp(now || new Date());
  let sec = (+o.hour) * 3600 + (+o.minute) * 60 + (+o.second);
  if (sec < 0) sec = 0;
  if (sec > 86400) sec = 86400;
  return (86400 - sec) * 1000;
}
function shiftDate(dateStr, delta) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return String(dateStr || '');
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]) + (delta | 0) * 86400000;
  const d = new Date(t);
  const y = d.getUTCFullYear();
  const mo = d.getUTCMonth() + 1;
  const da = d.getUTCDate();
  return y + '-' + (mo < 10 ? '0' : '') + mo + '-' + (da < 10 ? '0' : '') + da;
}
function find(id) {
  for (let i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) return CATALOG[i];
  return null;
}
function copyItem(it) {
  const o = {};
  for (const k in it) o[k] = it[k];
  return o;
}
function sellable(it) {
  return !!(it && RAR[it.r] && !it.pass && !it.badge && it.r !== 'legendary');
}
function mapOf(v) {
  return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
}
function num(v) {
  v = +v;
  return (isFinite(v) && v > 0) ? v : 0;
}
function clampStars(n) {
  n = n | 0;
  if (n < 0) return 0;
  if (n > 3) return 3;
  return n;
}

function defaultGleams() {
  return { v: 1, balance: 0, clear: {}, stars: {}, dailyClear: {}, dailyStars: {}, scoreSeen: { daily: 0, endless: 0 }, streakPaid: 0 };
}
function loadGleams(storage) {
  const data = defaultGleams();
  const d = readJSON(storage, GLEAM_KEY);
  if (!d) return data;
  const b = +d.balance;
  data.balance = (isFinite(b) && b > 0) ? Math.floor(b) : 0;
  data.clear = mapOf(d.clear);
  data.stars = mapOf(d.stars);
  data.dailyClear = mapOf(d.dailyClear);
  data.dailyStars = mapOf(d.dailyStars);
  const seen = mapOf(d.scoreSeen);
  data.scoreSeen.daily = num(seen.daily);
  data.scoreSeen.endless = num(seen.endless);
  data.streakPaid = num(d.streakPaid);
  return data;
}
function saveGleams(data, storage) {
  writeJSON(storage, GLEAM_KEY, {
    v: 1,
    balance: data.balance | 0,
    clear: data.clear || {},
    stars: data.stars || {},
    dailyClear: data.dailyClear || {},
    dailyStars: data.dailyStars || {},
    scoreSeen: {
      daily: data.scoreSeen && data.scoreSeen.daily | 0,
      endless: data.scoreSeen && data.scoreSeen.endless | 0,
    },
    streakPaid: data.streakPaid | 0,
  });
}
function defaultShop() {
  return { v: 1, own: [], eq: { armour: null, trail: null, crest: null, frame: null } };
}
function loadShop(storage) {
  const data = defaultShop();
  const d = readJSON(storage, SHOP_KEY);
  if (!d) return data;
  const own = [];
  if (Array.isArray(d.own)) {
    for (let i = 0; i < d.own.length; i++) {
      const id = d.own[i];
      const it = find(id);
      if (it && !it.badge && own.indexOf(id) < 0) own.push(id);
    }
  }
  data.own = own;
  const eq = d.eq && typeof d.eq === 'object' ? d.eq : {};
  SLOTS.forEach((cat) => {
    const id = eq[cat];
    if (id === 'fourfold' && cat === 'crest') data.eq.crest = 'fourfold';
    else if (id && own.indexOf(id) >= 0 && find(id) && find(id).cat === cat) data.eq[cat] = id;
  });
  return data;
}
function saveShop(data, storage) {
  const eq = {};
  SLOTS.forEach((cat) => { eq[cat] = data.eq[cat] || null; });
  writeJSON(storage, SHOP_KEY, { v: 1, own: data.own.slice(), eq });
}
function fourfoldLit(storage) {
  try { return storeOf(storage).getItem(FOURFOLD_KEY) === '1'; } catch (e) { return false; }
}
function owned(id, storage) {
  if (id === 'fourfold') return fourfoldLit(storage);
  return loadShop(storage).own.indexOf(id) >= 0;
}
function ownedInCat(cat, storage) {
  const shop = loadShop(storage);
  let n = 0;
  for (let i = 0; i < shop.own.length; i++) {
    const it = find(shop.own[i]);
    if (it && it.cat === cat) n++;
  }
  return n;
}
function priceOf(item, daily, storage) {
  if (!item || !RAR[item.r]) return 0;
  const n = ownedInCat(item.cat, storage);
  const p = RAR[item.r].p * (1 + 0.12 * n) * (daily ? (1 - DAILY_OFF) : 1);
  return Math.round(p / 50) * 50;
}
function featured(dateStr) {
  const R = rng(hash('vael' + String(dateStr || '')));
  const pool = CATALOG.filter((it) => it && RAR[it.r] && !it.pass && !it.badge);
  const out = [];
  const want = ['legendary', 'epic', 'rare', 'rare'];
  for (let r = 0; r < want.length; r++) {
    const cand = pool.filter((it) => it.r === want[r] && out.indexOf(it) < 0);
    if (cand.length) out.push(cand[Math.floor(R() * cand.length)]);
  }
  let guard = 0;
  while (out.length < DAILY_N && guard < 40) {
    guard++;
    const i = pool[Math.floor(R() * pool.length)];
    if (i && i.r !== 'legendary' && out.indexOf(i) < 0) out.push(i);
  }
  return out.map(copyItem);
}
function featuredOn(now) { return featured(londonDate(now)); }
function isFeatured(id, dateStr) {
  const list = featured(dateStr);
  for (let i = 0; i < list.length; i++) if (list[i].id === id) return true;
  return false;
}
function quote(id, dateStr, storage) {
  const item = find(id);
  if (!item) return { ok: false, reason: 'missing' };
  const daily = isFeatured(id, dateStr);
  const forSale = !item.pass && !item.badge && !!RAR[item.r] && (item.r !== 'legendary' || daily);
  const have = owned(id, storage);
  const price = forSale ? priceOf(item, daily, storage) : 0;
  const balance = loadGleams(storage).balance;
  return {
    ok: true,
    item: copyItem(item),
    daily,
    blocked: !forSale,
    owned: have,
    price,
    full: forSale ? priceOf(item, false, storage) : 0,
    balance,
    short: (forSale && !have && balance < price) ? (price - balance) : 0,
  };
}
function buy(id, dateStr, storage) {
  const st = storeOf(storage);
  const q = quote(id, dateStr, st);
  if (!q.item) return { ok: false, reason: 'missing' };
  if (q.owned) return { ok: false, reason: 'owned', item: q.item };
  if (q.blocked) return { ok: false, reason: 'locked', item: q.item };
  if (q.short > 0) return { ok: false, reason: 'poor', item: q.item, price: q.price, balance: q.balance, short: q.short };
  const em = loadGleams(st);
  const shop = loadShop(st);
  em.balance -= q.price;
  if (shop.own.indexOf(id) < 0) shop.own.push(id);
  shop.eq[q.item.cat] = id;
  saveGleams(em, st);
  saveShop(shop, st);
  return { ok: true, item: q.item, price: q.price, balance: em.balance, equipped: id };
}
function grantItem(id, storage) {
  const it = find(id);
  if (!it || it.badge) return false;
  const st = storeOf(storage);
  const shop = loadShop(st);
  if (shop.own.indexOf(id) >= 0) return false;
  shop.own.push(id);
  saveShop(shop, st);
  return true;
}
function equip(id, storage) {
  const it = find(id);
  if (!it) return { ok: false, reason: 'missing' };
  const st = storeOf(storage);
  if (it.badge) {
    if (!fourfoldLit(st)) return { ok: false, reason: 'locked' };
  } else if (loadShop(st).own.indexOf(id) < 0) return { ok: false, reason: 'owned' };
  const shop = loadShop(st);
  const wearing = shop.eq[it.cat] === id;
  shop.eq[it.cat] = wearing ? null : id;
  saveShop(shop, st);
  return { ok: true, equipped: shop.eq[it.cat] === id, id };
}
function clearSlot(cat, storage) {
  const st = storeOf(storage);
  const shop = loadShop(st);
  if (!shop.eq[cat]) return;
  shop.eq[cat] = null;
  saveShop(shop, st);
}
function streakFrom(em, today) {
  let cursor = today;
  if (!em.dailyClear[cursor]) cursor = shiftDate(today, -1);
  let n = 0;
  while (em.dailyClear[cursor] && n < 4000) {
    n++;
    cursor = shiftDate(cursor, -1);
  }
  return n;
}
function award(report, storage, now) {
  const st = storeOf(storage);
  const em = loadGleams(st);
  let gained = 0;
  const lines = [];
  report = report || {};
  const clears = mapOf(report.clears);
  let id;
  for (id in clears) {
    if (!Object.prototype.hasOwnProperty.call(clears, id)) continue;
    const n = clampStars(clears[id]);
    if (n <= 0) continue;
    if (!em.clear[id]) {
      em.clear[id] = 1;
      gained += GRANT_CLEAR;
      lines.push({ reason: 'clear', id: String(id), gleams: GRANT_CLEAR });
    }
    const prev = clampStars(em.stars[id]);
    if (n > prev) {
      const add = (n - prev) * GRANT_STAR;
      em.stars[id] = n;
      gained += add;
      lines.push({ reason: 'star', id: String(id), gleams: add, stars: n });
    }
  }
  const days = mapOf(report.daily);
  let date;
  for (date in days) {
    if (!Object.prototype.hasOwnProperty.call(days, date)) continue;
    const day = days[date];
    if (!day || !day.cleared) continue;
    const ds = clampStars(day.stars);
    if (!em.dailyClear[date]) {
      em.dailyClear[date] = 1;
      gained += GRANT_DAILY_CLEAR;
      lines.push({ reason: 'daily', id: String(date), gleams: GRANT_DAILY_CLEAR });
    }
    const pd = clampStars(em.dailyStars[date]);
    if (ds > pd) {
      const dadd = (ds - pd) * GRANT_DAILY_STAR;
      em.dailyStars[date] = ds;
      gained += dadd;
      lines.push({ reason: 'daily-star', id: String(date), gleams: dadd, stars: ds });
    }
  }
  const scores = mapOf(report.scores);
  ['daily', 'endless'].forEach((mode) => {
    if (scores[mode] == null) return;
    const next = Math.max(em.scoreSeen[mode] || 0, num(scores[mode]));
    const prev = em.scoreSeen[mode] || 0;
    if (next <= prev) return;
    SCORE_MILESTONES.forEach((m) => {
      if (prev < m.at && next >= m.at) {
        gained += m.gleams;
        lines.push({ reason: 'score', id: mode + ':' + m.at, gleams: m.gleams });
      }
    });
    em.scoreSeen[mode] = next;
  });
  const today = londonDate(now || new Date());
  const streak = report.streak != null ? Math.max(0, report.streak | 0) : streakFrom(em, today);
  STREAK_PAY.forEach((pay) => {
    if (streak >= pay.n && em.streakPaid < pay.n) {
      em.streakPaid = pay.n;
      gained += pay.gleams;
      lines.push({ reason: 'streak', id: String(pay.n), gleams: pay.gleams });
    }
  });
  if (gained > 0) {
    em.balance += gained;
    saveGleams(em, st);
  } else if (lines.length) saveGleams(em, st);
  return { gained, balance: em.balance, lines, streak };
}
function balance(storage) { return loadGleams(storage).balance; }

function starsForRun(run) {
  if (!run) return 0;
  const score = num(run.score);
  const chambers = Math.max(0, run.chambers | 0);
  const won = !!run.won;
  let s = 0;
  if (chambers >= 1 || score >= 400) s = 1;
  if (won || score >= 2500 || chambers >= 6) s = 2;
  if ((won && score >= 4000) || chambers >= 12 || score >= 7000) s = 3;
  return s;
}
function settleRun(run, score, storage, now) {
  if (!run) return { gleams: 0, xp: 0, stars: 0, lines: [] };
  const when = now || new Date();
  const date = run.date || londonDate(when);
  const stars = starsForRun({ won: !!run.won, score, chambers: run.chambers | 0, mode: run.mode });
  const report = { clears: {}, daily: {}, scores: {} };
  if (run.mode === 'daily') {
    report.scores.daily = score | 0;
    if (run.won) {
      const n = Math.max(1, stars);
      report.clears['daily:' + date] = n;
      report.daily[date] = { cleared: true, stars: n };
    }
  } else if (run.mode === 'endless') {
    report.scores.endless = score | 0;
    if ((run.chambers | 0) > 0) report.clears.endless = Math.max(1, stars);
  }
  const gleam = award(report, storage, when);
  const em = loadGleams(storage);
  const chamber = report.clears['daily:' + date] ? ('daily:' + date) : (report.clears.endless ? 'endless' : null);
  const xp = noteProgress({
    chamber,
    stars: chamber ? (report.clears[chamber] || 0) : 0,
    daily: run.mode === 'daily' && run.won ? date : null,
    streak: streakFrom(em, londonDate(when)),
  }, storage, when);
  return { gleams: gleam.gained, xp: xp.gained, stars, lines: gleam.lines, balance: gleam.balance, tier: xp.after };
}
function migrateFromVault(vault, storage, now) {
  const report = { clears: {}, daily: {}, scores: {} };
  if (vault && typeof vault === 'object') {
    if (num(vault.bestEndless)) report.scores.endless = num(vault.bestEndless);
    const best = vault.bestDaily;
    if (best && best.date && num(best.score)) {
      report.scores.daily = num(best.score);
      const stars = starsForRun({ won: true, score: num(best.score), chambers: 9, mode: 'daily' });
      report.clears['daily:' + best.date] = Math.max(1, stars);
      report.daily[best.date] = { cleared: true, stars: Math.max(1, stars) };
    }
  }
  const gleam = award(report, storage, now || new Date());
  if (report.daily && Object.keys(report.daily).length) {
    const em = loadGleams(storage);
    const date = Object.keys(report.daily)[0];
    noteProgress({
      chamber: 'daily:' + date,
      stars: report.clears['daily:' + date] || 0,
      daily: date,
      streak: streakFrom(em, londonDate(now || new Date())),
    }, storage, now || new Date());
  }
  return gleam;
}

function emptyNoted() { return { chambers: {}, daily: {}, streak: 0 }; }
function defaultSeason(month) {
  return { v: 1, month, xp: 0, claimed: [], banner: false, noted: emptyNoted() };
}
function loadSeason(storage, now) {
  const cur = londonMonth(now || new Date());
  const d = readJSON(storage, SEASON_KEY);
  if (!d || d.month !== cur) {
    const fresh = defaultSeason(cur);
    if (d && d.month && d.month !== cur) {
      fresh.banner = true;
      saveSeason(fresh, storage);
    }
    return fresh;
  }
  const data = defaultSeason(cur);
  const xp = +d.xp;
  data.xp = (isFinite(xp) && xp > 0) ? Math.floor(xp) : 0;
  data.banner = !!d.banner;
  if (Array.isArray(d.claimed)) {
    d.claimed.forEach((t) => {
      t = t | 0;
      if (t >= 1 && t <= TIERS && data.claimed.indexOf(t) < 0) data.claimed.push(t);
    });
  }
  const noted = d.noted && typeof d.noted === 'object' ? d.noted : {};
  data.noted.chambers = mapOf(noted.chambers);
  data.noted.daily = mapOf(noted.daily);
  data.noted.streak = num(noted.streak);
  return data;
}
function saveSeason(data, storage) {
  writeJSON(storage, SEASON_KEY, {
    v: 1,
    month: data.month,
    xp: data.xp | 0,
    claimed: data.claimed.slice(),
    banner: !!data.banner,
    noted: {
      chambers: data.noted.chambers || {},
      daily: data.noted.daily || {},
      streak: data.noted.streak | 0,
    },
  });
}
function tierOf(xp) {
  return Math.min(TIERS, Math.floor(Math.max(0, xp) / XP_TIER));
}
function tierReward(t) {
  t = t | 0;
  let it = null;
  for (let i = 0; i < CATALOG.length; i++) if (CATALOG[i].pass === t) it = CATALOG[i];
  if (!it) return null;
  return { tier: t, item: copyItem(it), keep: 40 + t * 10 };
}
function pass(storage, now) {
  const data = loadSeason(storage, now);
  const tier = tierOf(data.xp);
  const into = data.xp - tier * XP_TIER;
  return {
    month: data.month,
    name: monthName(data.month),
    xp: data.xp,
    tier,
    tiers: TIERS,
    into: tier >= TIERS ? XP_TIER : into,
    need: XP_TIER,
    claimed: data.claimed.slice(),
    banner: !!data.banner,
    days: daysLeft(now),
    maxed: tier >= TIERS,
  };
}
function dismissBanner(storage, now) {
  const data = loadSeason(storage, now);
  data.banner = false;
  saveSeason(data, storage);
  return pass(storage, now);
}
function noteProgress(ev, storage, now) {
  ev = ev || {};
  const st = storeOf(storage);
  const had = readJSON(st, SEASON_KEY);
  const data = loadSeason(st, now);
  let gain = 0;
  if (ev.chamber != null && ev.stars) {
    const id = String(ev.chamber);
    const prev = clampStars(data.noted.chambers[id]);
    const next = Math.max(prev, clampStars(ev.stars));
    if (next > prev) {
      gain += (next - prev) * XP_STAR;
      data.noted.chambers[id] = next;
    }
  }
  if (ev.daily) {
    const date = String(ev.daily);
    const ds = clampStars(ev.stars);
    if (data.noted.daily[date] == null) {
      data.noted.daily[date] = 0;
      gain += XP_DAILY_CLEAR;
    }
    const pd = clampStars(data.noted.daily[date]);
    if (ds > pd) {
      gain += (ds - pd) * XP_DAILY_STAR;
      data.noted.daily[date] = ds;
    }
  }
  if (ev.streak != null) {
    let streak = ev.streak | 0;
    if (streak < 0) streak = 0;
    const sprev = data.noted.streak | 0;
    if (streak < sprev) data.noted.streak = streak;
    else if (streak > sprev) {
      gain += (streak - sprev) * XP_STREAK;
      data.noted.streak = streak;
    }
  }
  const before = tierOf(data.xp);
  if (gain > 0) data.xp += gain;
  if (gain > 0 || data.banner || !had || (had && had.month !== data.month)) saveSeason(data, st);
  const after = tierOf(data.xp);
  return { gained: gain, xp: data.xp, before, after, tierUp: after > before, month: data.month };
}
function claim(tier, storage, now) {
  tier = tier | 0;
  const reward = tierReward(tier);
  if (!reward) return { ok: false, reason: 'range' };
  const st = storeOf(storage);
  const data = loadSeason(st, now);
  if (tierOf(data.xp) < tier) return { ok: false, reason: 'locked', tier };
  if (data.claimed.indexOf(tier) >= 0) return { ok: false, reason: 'claimed', tier };
  data.claimed.push(tier);
  const already = owned(reward.item.id, st);
  let gleams = 0;
  if (!already) grantItem(reward.item.id, st);
  else {
    gleams = reward.keep;
    const em = loadGleams(st);
    em.balance += gleams;
    saveGleams(em, st);
  }
  saveSeason(data, st);
  return { ok: true, tier, item: reward.item, duplicate: already, gleams, balance: loadGleams(st).balance };
}
function claimable(storage, now) {
  const data = loadSeason(storage, now);
  const t = tierOf(data.xp);
  let n = 0;
  for (let k = 1; k <= t; k++) if (data.claimed.indexOf(k) < 0) n++;
  return n;
}
function present(storage) {
  const shop = loadShop(storage);
  const out = {
    armour: null, trail: null, crest: null, frame: null,
    tint: null, cape: null, trailColor: null, trailStyle: null,
    crestStyle: null, crestId: null, frameStyle: null, fourfold: false,
  };
  const k = shop.eq.armour && find(shop.eq.armour);
  if (k && shop.own.indexOf(k.id) >= 0) {
    out.armour = k.id;
    out.tint = k.tint;
    out.cape = k.cape;
  }
  const tr = shop.eq.trail && find(shop.eq.trail);
  if (tr && shop.own.indexOf(tr.id) >= 0) {
    out.trail = tr.id;
    out.trailColor = tr.color;
    out.trailStyle = tr.style || 'dust';
  }
  const cr = shop.eq.crest && find(shop.eq.crest);
  if (cr && cr.id === 'fourfold' && fourfoldLit(storage)) {
    out.crest = cr.id;
    out.crestStyle = 'four';
    out.crestId = cr.id;
    out.fourfold = true;
  } else if (cr && shop.own.indexOf(cr.id) >= 0) {
    out.crest = cr.id;
    out.crestStyle = cr.style || 'mill';
    out.crestId = cr.id;
  }
  const fr = shop.eq.frame && find(shop.eq.frame);
  if (fr && shop.own.indexOf(fr.id) >= 0) {
    out.frame = fr.id;
    out.frameStyle = fr.style || 'arch';
  }
  return out;
}
function items() { return CATALOG.filter((it) => !it.badge).map(copyItem); }
function shopItems(cat) {
  return CATALOG.filter((it) => sellable(it) && (!cat || it.cat === cat)).map(copyItem);
}
function rackItems(cat, storage) {
  const list = shopItems(cat);
  CATALOG.forEach((it) => {
    if (it.badge || it.cat !== cat) return;
    if (it.r === 'legendary' && !it.pass && owned(it.id, storage)) list.push(copyItem(it));
    if (it.pass && owned(it.id, storage)) list.push(copyItem(it));
  });
  return list;
}
function fmt(n) {
  n = Math.round(+n || 0);
  const sign = n < 0 ? '-' : '';
  let s = String(Math.abs(n));
  let out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return sign + s + out;
}
function acceptFourfoldMessage(data, storage) {
  if (!data || typeof data !== 'object') return false;
  if (data.type !== 'arcade-fourfold' || data.value !== true) return false;
  try { storeOf(storage).setItem(FOURFOLD_KEY, '1'); } catch (e) { return false; }
  return true;
}
function installFourfoldListener(target, storage, onChange) {
  const win = target || (typeof window !== 'undefined' ? window : null);
  if (!win || typeof win.addEventListener !== 'function') return function () {};
  const onMsg = (ev) => {
    const parent = win.parent || null;
    const source = ev && ev.source;
    if (source && source !== win && source !== parent) return;
    if (acceptFourfoldMessage(ev && ev.data, storage)) {
      if (typeof onChange === 'function') onChange();
    }
  };
  win.addEventListener('message', onMsg);
  return function () {
    try { win.removeEventListener('message', onMsg); } catch (e) { /* ignore */ }
  };
}

export {
  GLEAM_KEY, SHOP_KEY, SEASON_KEY, FOURFOLD_KEY, VAULT_KEY, CURRENCY,
  RAR, CATS, TIERS, XP_TIER, DAILY_OFF, SLOTS,
  GRANT_CLEAR, GRANT_STAR, GRANT_DAILY_CLEAR, GRANT_DAILY_STAR,
  XP_STAR, XP_DAILY_CLEAR, XP_DAILY_STAR, XP_STREAK,
  STREAK_PAY, SCORE_MILESTONES,
  londonDate, londonMonth, monthName, daysLeft, msUntilMidnight, shiftDate,
  items, shopItems, rackItems, find, sellable,
  loadGleams, loadShop, balance, owned, priceOf,
  featured, featuredOn, quote, buy, grantItem,
  equip, clearSlot, fourfoldLit, award, starsForRun, settleRun, migrateFromVault,
  pass, dismissBanner, noteProgress, claim, claimable,
  tierReward, tierOf, present, fmt,
  acceptFourfoldMessage, installFourfoldListener,
};
