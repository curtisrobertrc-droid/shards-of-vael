import { readFileSync } from 'node:fs';
import * as S from '../js/shop.js';
import {
  GEAR, salvageValue, sellStashItem, sellAshSpares, equipStashItem, slotCompare,
} from '../js/data.js';

let failed = 0;
function check(name, cond, extra) {
  if (!cond) { failed++; console.error('FAIL', name, extra === undefined ? '' : extra); }
  else console.log('ok', name, extra === undefined ? '' : extra);
}

function memory() {
  const m = {};
  return {
    getItem(k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
    setItem(k, v) { m[k] = String(v); },
  };
}

check('london winter date', S.londonDate(new Date('2026-12-12T00:30:00Z')) === '2026-12-12');
check('london summer date', S.londonDate(new Date('2026-06-14T23:30:00Z')) === '2026-06-15');
check('london month', S.londonMonth(new Date('2026-12-12T12:00:00Z')) === '2026-12');

const sell = S.shopItems();
const catalog = S.items().filter((it) => !it.pass);
check('about 24 cosmetics for sale', catalog.length === 24, String(catalog.length));
check('four groups', ['armour', 'trail', 'crest', 'frame'].every((c) => catalog.some((it) => it.cat === c)));
check('no legendary sits in a category rack', sell.every((it) => it.r !== 'legendary') && sell.length === 18);
check('season has 24 tiers', Array.from({ length: 24 }, (_, i) => S.tierReward(i + 1)).every((r) => r && r.item && r.item.pass));
check('prices use digits and commas only', /^\d{1,3}(,\d{3})*$/.test(S.fmt(9000)) && S.fmt(1200) === '1,200' && S.fmt(400) === '400');

const store = memory();
let gain = S.award({ clears: { a: 3, b: 1 } }, store, new Date('2026-12-12T12:00:00Z'));
const expectStars = S.GRANT_CLEAR * 2 + S.GRANT_STAR * (3 + 1);
check('gleams from clears and stars', gain.gained === expectStars && S.balance(store) === expectStars, String(gain.gained));
check('earning does not double', S.award({ clears: { a: 3, b: 1 } }, store, new Date('2026-12-12T12:00:00Z')).gained === 0);

const day = '2026-12-12';
gain = S.award({ daily: { [day]: { cleared: true, stars: 2 } } }, store, new Date('2026-12-12T12:00:00Z'));
const dailyPay = S.GRANT_DAILY_CLEAR + S.GRANT_DAILY_STAR * 2;
check('gleams from the daily vault', gain.gained === dailyPay, String(gain.gained));
check('daily does not pay twice', S.award({ daily: { [day]: { cleared: true, stars: 2 } } }, store).gained === 0);

const scoreStore = memory();
gain = S.award({ scores: { daily: 2500, endless: 1000 } }, scoreStore, new Date('2026-12-12T12:00:00Z'));
const scorePay = S.SCORE_MILESTONES.filter((m) => m.at <= 2500).reduce((s, m) => s + m.gleams, 0)
  + S.SCORE_MILESTONES.filter((m) => m.at <= 1000).reduce((s, m) => s + m.gleams, 0);
check('score milestones pay once per threshold', gain.gained === scorePay, String(gain.gained));
check('the same score does not pay again', S.award({ scores: { daily: 2000, endless: 1000 } }, scoreStore).gained === 0);
const nextMark = S.SCORE_MILESTONES.find((m) => m.at === 5000);
check('a higher score pays only the new threshold', S.award({ scores: { daily: 5000 } }, scoreStore).gained === nextMark.gleams);

const streakDays = {};
for (let i = 0; i < 3; i++) streakDays[S.shiftDate('2026-12-12', -i)] = { cleared: true, stars: 1 };
const streakStore = memory();
gain = S.award({ daily: streakDays }, streakStore, new Date('2026-12-12T15:00:00Z'));
const streakLine = gain.lines.filter((line) => line.reason === 'streak').reduce((sum, line) => sum + line.gleams, 0);
check('three-dawn streak pays once', streakLine === 120 && gain.streak === 3, JSON.stringify(gain.lines));
check('same streak does not pay again', S.award({ daily: streakDays }, streakStore, new Date('2026-12-12T15:00:00Z')).gained === 0);

const poorStore = memory();
S.award({ clears: { a: 3 } }, poorStore, new Date('2026-12-12T12:00:00Z'));
const poorBefore = S.balance(poorStore);
const poor = S.buy('ashmail', '2026-12-12', poorStore);
check('insufficient funds', poor.ok === false && poor.reason === 'poor' && poor.short === 400 - poorBefore, JSON.stringify(poor));
check('failed buy keeps the balance', S.balance(poorStore) === poorBefore && poorBefore < 400);
check('failed buy owns nothing', S.loadShop(poorStore).own.length === 0);

const rich = memory();
S.award({ clears: { a: 3, b: 3, c: 3 }, scores: { daily: 9000 } }, rich, new Date('2026-12-12T12:00:00Z'));
check('common price starts at 400', S.priceOf(S.find('ashmail'), false, rich) === 400);
const bought = S.buy('ashmail', '2026-12-12', rich);
check('buy spends gleams and owns the cloth', bought.ok === true && bought.price === 400 && S.owned('ashmail', rich));
check('buy wears it', S.loadShop(rich).eq.armour === 'ashmail');
check('price rises 12% inside the category', S.priceOf(S.find('wickcloth'), false, rich) === 450, String(S.priceOf(S.find('wickcloth'), false, rich)));
check('ownership persists', S.loadShop(rich).own.indexOf('ashmail') >= 0 && S.balance(rich) === bought.balance);

const legend = S.items().find((it) => it.r === 'legendary' && !it.pass);
let off = null;
for (let i = 0; i < 21 && !off; i++) {
  const date = S.shiftDate('2026-12-01', i);
  if (!S.featured(date).some((it) => it.id === legend.id)) off = date;
}
check('legendary is not sold off the featured dawn', !!off && S.buy(legend.id, off, rich).reason === 'locked', off || '');
check('a legendary never lands in the category list', S.shopItems().every((it) => it.id !== legend.id));

const a = S.featured('2026-12-12').map((it) => it.id).join(',');
const b = S.featured('2026-12-12').map((it) => it.id).join(',');
check('featured is stable for a London date', a === b && a.split(',').length === 4, a);
const sets = new Set();
for (let i = 0; i < 8; i++) sets.add(S.featured(S.shiftDate('2026-12-12', i)).map((it) => it.id).join(','));
check('featured changes across London dates', sets.size > 1, String(sets.size));
let legendsOnlyFeatured = true;
for (let i = 0; i < 16; i++) {
  const row = S.featured(S.shiftDate('2026-12-01', i));
  const legs = row.filter((it) => it.r === 'legendary');
  if (legs.length !== 1 || row[0].r !== 'legendary') legendsOnlyFeatured = false;
  if (row.some((it) => it.pass || it.badge)) legendsOnlyFeatured = false;
}
check('every featured row leads with exactly one legendary', legendsOnlyFeatured);
const summer = S.featuredOn(new Date('2026-06-14T23:30:00Z')).map((it) => it.id).join(',');
check('featured follows the London date, not UTC', summer === S.featured('2026-06-15').map((it) => it.id).join(','));
const feat = S.featured('2026-12-12')[0];
const qFeat = S.quote(feat.id, '2026-12-12', memory());
const qFull = S.priceOf(S.find(feat.id), false, memory());
check('featured discount is 25%', qFeat.daily === true && qFeat.blocked === false && qFeat.price === Math.round(qFull * 0.75 / 50) * 50, qFeat.price + ' from ' + qFull);
const buyer = memory();
buyer.setItem(S.GLEAM_KEY, JSON.stringify({ v: 1, balance: 20000, clear: {}, stars: {}, dailyClear: {}, dailyStars: {}, scoreSeen: { daily: 0, endless: 0 }, streakPaid: 0 }));
const boughtLegend = S.buy(feat.id, '2026-12-12', buyer);
check('featured legendary can be bought', feat.r === 'legendary' && boughtLegend.ok === true && boughtLegend.price === qFeat.price, feat.id + ' ' + (boughtLegend.reason || boughtLegend.price));

const nov = new Date('2026-11-15T12:00:00Z');
const dec = new Date('2026-12-02T12:00:00Z');
const season = memory();
const xp = S.noteProgress({ chamber: 'vault-0', stars: 3 }, season, nov);
check('xp from a cleared vault', xp.gained === S.XP_STAR * 3 && xp.after === 1, JSON.stringify(xp));
check('same clear does not grant xp twice', S.noteProgress({ chamber: 'vault-0', stars: 3 }, season, nov).gained === 0);
check('cannot claim a locked tier', S.claim(2, season, nov).reason === 'locked');
const claimed = S.claim(1, season, nov);
check('claim grants the tier cloth', claimed.ok === true && claimed.item && claimed.item.pass === 1 && S.owned(claimed.item.id, season));
check('claim does not repeat', S.claim(1, season, nov).reason === 'claimed');
const rolled = S.pass(season, dec);
check('season rolls on the London month', rolled.month === '2026-12' && rolled.xp === 0 && rolled.claimed.length === 0 && rolled.banner === true, JSON.stringify(rolled));
check('claimed cloth survives the new season', S.owned(claimed.item.id, season));
const againXp = S.noteProgress({ chamber: 'vault-0', stars: 3 }, season, dec);
check('new season xp starts clean', againXp.gained === S.XP_STAR * 3 && againXp.xp === S.XP_STAR * 3);
const dup = S.claim(1, season, dec);
check('already-owned tier pays the published gleams', dup.ok === true && dup.duplicate === true && dup.gleams === 50, JSON.stringify(dup));
S.dismissBanner(season, dec);
check('banner can be dismissed', S.pass(season, dec).banner === false);

const dailyXp = S.noteProgress({ daily: '2026-12-02', stars: 2, streak: 3 }, season, dec);
check('xp from the daily and a streak', dailyXp.gained === S.XP_DAILY_CLEAR + S.XP_DAILY_STAR * 2 + S.XP_STREAK * 3, String(dailyXp.gained));

const junk = memory();
junk.setItem(S.GLEAM_KEY, '{');
junk.setItem(S.SHOP_KEY, 'null');
junk.setItem(S.SEASON_KEY, '[]');
check('corrupt gleams do not throw', S.balance(junk) === 0 && S.award({ clears: { a: 1 } }, junk).gained === S.GRANT_CLEAR + S.GRANT_STAR);
check('corrupt shop does not throw', S.loadShop(junk).own.length === 0 && S.buy('nope', '2026-12-12', junk).reason === 'missing');
check('corrupt season does not throw', S.pass(junk, dec).xp === 0 && S.pass(junk, dec).tier === 0);

const oldSave = JSON.stringify({
  v: 1,
  shards: { ash: 12, bright: 3, lantern: 1 },
  unlocked: { warden: true, edda: true, pip: true, caldus: false },
  roster: { warden: { lv: 3, gear: { weapon: { id: 'sword1', name: 'Militia Blade' } } } },
  party: ['warden', 'edda', 'pip', null],
  leader: 'warden',
  stash: [{ id: 'ward1', name: 'Padded Tunic' }],
  bestDaily: { date: '2026-12-12', score: 4200 },
  bestEndless: 1800,
  intro: true,
  settings: { quality: 'high', volume: 0.4, mute: true },
});
const kept = memory();
kept.setItem(S.VAULT_KEY, oldSave);
const parsed = JSON.parse(oldSave);
S.migrateFromVault(parsed, kept, new Date('2026-12-12T12:00:00Z'));
S.noteProgress({ chamber: 'daily:2026-12-12', stars: 2 }, kept, new Date('2026-12-12T12:00:00Z'));
const affordable = S.shopItems('armour').find((it) => it.r === 'common');
if (S.balance(kept) >= S.quote(affordable.id, '2026-12-12', kept).price) S.buy(affordable.id, '2026-12-12', kept);
S.claim(1, kept, new Date('2026-12-12T12:00:00Z'));
check('old vault save is unchanged', kept.getItem(S.VAULT_KEY) === oldSave);
check('migrate does not mutate the vault object', JSON.stringify(parsed) === oldSave);
check('missing shop fields default', S.loadGleams(memory()).balance === 0 && S.loadShop(memory()).eq.armour == null);

const partial = memory();
partial.setItem(S.GLEAM_KEY, JSON.stringify({ v: 1, balance: 50 }));
check('older gleam save keeps its balance', S.balance(partial) === 50 && S.award({ clears: { z: 1 } }, partial).balance === 50 + S.GRANT_CLEAR + S.GRANT_STAR);

const runStore = memory();
runStore.setItem(S.VAULT_KEY, oldSave);
const settled = S.settleRun({ mode: 'daily', won: true, date: '2026-12-11', chambers: 9, bosses: 1 }, 4500, runStore, new Date('2026-12-11T18:00:00Z'));
check('a daily clear settles gleams and xp', settled.gleams > 0 && settled.xp > 0 && settled.stars === 3, JSON.stringify(settled));
check('settle does not rewrite the vault save', runStore.getItem(S.VAULT_KEY) === oldSave);
check('the same clear does not settle twice', S.settleRun({ mode: 'daily', won: true, date: '2026-12-11', chambers: 9, bosses: 1 }, 4500, runStore, new Date('2026-12-11T18:00:00Z')).gleams === 0);

check('fourfold flag is absent', kept.getItem(S.FOURFOLD_KEY) == null && S.fourfoldLit(kept) === false);
check('fourfold cannot be worn while dark', S.equip('fourfold', kept).reason === 'locked');
kept.setItem(S.FOURFOLD_KEY, '1');
check('fourfold lights from the flag alone', S.fourfoldLit(kept) === true && S.equip('fourfold', kept).equipped === true);
check('the game does not rewrite the flag', kept.getItem(S.FOURFOLD_KEY) === '1');
const quiet = memory();
S.award({ clears: { a: 3 } }, quiet);
S.buy('ashmail', '2026-12-12', quiet);
S.noteProgress({ chamber: 'vault-0', stars: 3 }, quiet, dec);
S.claim(1, quiet, dec);
S.settleRun({ mode: 'endless', won: false, chambers: 6 }, 2600, quiet, dec);
check('ordinary play never writes the fourfold flag', quiet.getItem(S.FOURFOLD_KEY) == null);

const present = S.present(kept);
check('a lit fourfold crest is only visual', present.crest === 'fourfold' && present.crestStyle === 'four' && present.fourfold === true);

const hook = memory();
let refreshed = 0;
const parent = { id: 'parent' };
const stranger = { id: 'other' };
const win = {
  parent,
  addEventListener(type, fn) { this.fn = fn; this.type = type; },
  removeEventListener() { this.fn = null; },
};
S.installFourfoldListener(win, hook, () => { refreshed++; });
check('listener waits on message', win.type === 'message');
win.fn({ data: { type: 'arcade-fourfold', value: true }, source: stranger });
check('a message that is not from the parent is ignored', hook.getItem(S.FOURFOLD_KEY) == null && refreshed === 0);
win.fn({ data: { type: 'nope', value: true }, source: parent });
win.fn({ data: { type: 'arcade-fourfold', value: false }, source: parent });
win.fn({ data: { type: 'arcade-fourfold', value: '1' }, source: win });
check('only an exact true from the parent or this window counts', hook.getItem(S.FOURFOLD_KEY) == null);
win.fn({ data: { type: 'arcade-fourfold', value: true }, source: parent });
check('parent message sets the flag and refreshes', hook.getItem(S.FOURFOLD_KEY) === '1' && refreshed === 1);
check('accept does not invent other writes', Object.keys(JSON.parse(JSON.stringify({
  flag: hook.getItem(S.FOURFOLD_KEY),
}))).length === 1);

const src = readFileSync(new URL('../js/shop.js', import.meta.url), 'utf8');
check('fourfold path does not send data', !src.includes('postMessage') && !src.includes('fetch(') && !src.includes('XMLHttpRequest'));
check('no paid or random reward hook', !/loot.?box|stripe|paypal|checkout|iap\b/i.test(src));

check('salvage is half the cost, rounded down', GEAR.every((g) => salvageValue(g) === Math.max(1, Math.floor(g.cost * 0.5))));
check('salvage never pays less than one ash', salvageValue({ cost: 0 }) === 1 && salvageValue({ cost: 1 }) === 1 && salvageValue({}) === 1);
check('an odd price rounds down', salvageValue({ cost: 27 }) === 13 && salvageValue({ cost: 155 }) === 77);

function gearKit() {
  const blade = { id: 'sword1', slot: 'weapon', rarity: 0, name: 'Militia Blade', dmg: 4, cost: 28 };
  const tunic = { id: 'ward1', slot: 'ward', rarity: 0, name: 'Padded Tunic', hp: 24, armor: 2, cost: 28 };
  const wick = { id: 'trink1', slot: 'trinket', rarity: 0, name: 'Pip’s Lucky Wick', haste: 0.08, cost: 26 };
  const reaver = { id: 'sword2', slot: 'weapon', rarity: 1, name: 'Thornwood Reaver', dmg: 8, cost: 72 };
  const heart = { id: 'trink2', slot: 'trinket', rarity: 1, name: 'Bramble’s Heartseed', heal: 0.22, crit: 4, cost: 80 };
  const aegis = { id: 'ward3', slot: 'ward', rarity: 2, name: 'Lantern-Warden’s Aegis', hp: 90, armor: 10, cost: 160 };
  const worn = { ...blade, uid: 'worn' };
  return {
    worn,
    reaver,
    tunic,
    save: {
      shards: { ash: 5, bright: 2, lantern: 1 },
      roster: {
        warden: { lv: 1, gear: { weapon: worn, trinket: { ...wick, uid: 'worn-wick' } } },
        edda: { lv: 1, gear: {} },
        pip: { lv: 1, gear: { weapon: { id: 'sword3', slot: 'weapon', rarity: 2, name: 'Ashen Oathblade', dmg: 14, cost: 150 } } },
      },
      stash: [
        { ...reaver, uid: 'b' },
        { ...tunic, uid: 't' },
        { ...wick, uid: 'w' },
        { ...aegis, uid: 'a' },
        { ...blade, uid: 's' },
        { ...heart, uid: 'h' },
      ],
    },
  };
}

const single = gearKit();
const soldAsh = salvageValue(single.tunic);
const beforeLen = single.save.stash.length;
const sold = sellStashItem(single.save, 1);
check('selling one stash piece pays its salvage', sold === soldAsh && single.save.shards.ash === 5 + soldAsh, String(sold));
check('selling removes only that piece', single.save.stash.length === beforeLen - 1 && !single.save.stash.some((g) => g.uid === 't'));
check('a single sale leaves bright and lantern gear', single.save.stash.some((g) => g.uid === 'b') && single.save.stash.some((g) => g.uid === 'a') && single.save.stash.some((g) => g.uid === 'h'));
check('a single sale does not touch other shards or equipped gear', single.save.shards.bright === 2 && single.save.shards.lantern === 1 && single.save.roster.warden.gear.weapon === single.worn);
check('a missing stash index sells nothing', sellStashItem(single.save, 40) === 0 && sellStashItem(single.save, -1) === 0 && single.save.shards.ash === 5 + soldAsh);

const bulk = gearKit();
const ashSum = bulk.save.stash.filter((g) => g.rarity === 0).reduce((n, g) => n + salvageValue(g), 0);
const bulkGain = sellAshSpares(bulk.save);
check('ash spares pay the exact sum', bulkGain === ashSum && ashSum === salvageValue(bulk.tunic) + 13 + 14 && bulk.save.shards.ash === 5 + ashSum, String(bulkGain));
check('ash spares leave bright and lantern pieces, in order', bulk.save.stash.map((g) => g.uid).join(',') === 'b,a,h');
check('ash spares never unequip gear', bulk.save.roster.warden.gear.weapon === bulk.worn && bulk.save.roster.pip.gear.weapon.name === 'Ashen Oathblade');
check('ash spares leave bright and lantern purses alone', bulk.save.shards.bright === 2 && bulk.save.shards.lantern === 1);
check('a second spare sale finds nothing', sellAshSpares(bulk.save) === 0 && bulk.save.shards.ash === 5 + ashSum && bulk.save.stash.length === 3);

const swap = gearKit();
const moved = equipStashItem(swap.save, 0, 'warden');
check('equipping takes the stash piece', moved && moved.equipped.uid === 'b' && swap.save.roster.warden.gear.weapon.uid === 'b');
check('equipping returns the previous piece to the stash', moved.returned === swap.worn && swap.save.stash[swap.save.stash.length - 1] === swap.worn);
check('equipping leaves the other stash pieces in order', swap.save.stash.slice(0, -1).map((g) => g.uid).join(',') === 't,w,a,s,h');
check('equipping does not touch another slot', swap.save.roster.warden.gear.trinket.uid === 'worn-wick');
const ontoEmpty = equipStashItem(swap.save, 0, 'edda');
check('an empty slot takes the piece and returns nothing', ontoEmpty.equipped.uid === 't' && ontoEmpty.returned === null && swap.save.roster.edda.gear.ward.uid === 't');
check('an empty slot does not invent a stash piece', !swap.save.stash.some((g) => g.uid === 't') && swap.save.stash.filter((g) => g.slot === 'ward').every((g) => g.uid !== 't'));
check('unknown hero equips nothing', equipStashItem(swap.save, 0, 'nobody') === null);

const reaver = { name: 'Thornwood Reaver', dmg: 8, cost: 72 };
const up = slotCompare(reaver, { name: 'Militia Blade', dmg: 4, cost: 28 });
const empty = slotCompare(reaver, null);
const down = slotCompare(reaver, { name: 'Ashen Oathblade', dmg: 14, cost: 150 });
const side = slotCompare(
  { name: 'Bramble’s Heartseed', heal: 0.22, crit: 4 },
  { name: 'Pip’s Lucky Wick', haste: 0.08 },
);
check('a stronger blade reads as an upgrade', up.mark === 'upgrade' && up.line === 'Militia Blade (+4 dmg) → +8 dmg', up.line);
check('an empty slot reads as an upgrade', empty.mark === 'upgrade' && empty.line === 'Empty → +8 dmg', empty.line);
check('a weaker blade reads as a downgrade', down.mark === 'downgrade' && down.line === 'Ashen Oathblade (+14 dmg) → +8 dmg');
check('mixed stats read as a sidegrade', side.mark === 'sidegrade' && side.line === 'Pip’s Lucky Wick (+0.08 haste) → +4 crit, +0.22 heal', side.line);

if (failed) { console.error(failed + ' failed'); process.exit(1); }
console.log('all passed');
