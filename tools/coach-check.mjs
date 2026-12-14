// Seen flag, and proof the coach does not move the daily seed or the score.
import { readFileSync } from 'node:fs';
import { dailyVaultSeed, hashSeed, vaultScore, makeRooms } from '../js/data.js';
import {
  COACH_SEEN_KEY, readSeen, writeSeen, shouldShowCoach, signalsOf, tickStep, STEP_IDS,
} from '../js/coach.js';

let failed = 0;
function check(name, cond, extra) {
  if (!cond) { failed++; console.error('FAIL', name, extra === undefined ? '' : extra); }
  else console.log('ok', name);
}

function mem() {
  const m = new Map();
  return {
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { m.set(k, String(v)); },
  };
}

const store = mem();
store.setItem('vael_vault_v1', '{"v":1,"shards":{"ash":3,"bright":1,"lantern":0}}');
const vaultBefore = store.getItem('vael_vault_v1');
check('unseen starts clear', readSeen(store) === false);
check('write seen', writeSeen(store) === true && readSeen(store) === true);
check('seen flag is its own key', store.getItem(COACH_SEEN_KEY) === '1');
check('seen flag leaves the vault save alone', store.getItem('vael_vault_v1') === vaultBefore);
check('only the exact flag counts', readSeen({ getItem: () => '0' }) === false && readSeen({ getItem: () => '' }) === false);

const bad = {
  getItem() { throw new Error('storage blocked'); },
  setItem() { throw new Error('storage blocked'); },
};
let threw = false;
try {
  check('blocked read is unseen', readSeen(bad) === false);
  check('blocked write does not throw', writeSeen(bad) === false);
} catch (e) {
  threw = true;
}
check('storage errors stay inside the coach', threw === false);

check('first chamber shows the coach', shouldShowCoach({ seen: false, chamber: 0 }));
check('a seen player does not see it again', shouldShowCoach({ seen: true, chamber: 0 }) === false);
check('replay shows it again', shouldShowCoach({ seen: true, replay: true, chamber: 0 }));
check('later chambers stay quiet', shouldShowCoach({ seen: false, chamber: 1 }) === false);
check('replay does not start mid-vault', shouldShowCoach({ seen: false, replay: true, chamber: 3 }) === false);
check('a challenge arrival is the first chamber', shouldShowCoach({ seen: false, chamber: 0 }) === true);
check('a seen challenge skips the coach', shouldShowCoach({ seen: true, chamber: 0, replay: false }) === false);

const still = signalsOf(
  { lx: 10, lz: 2, allies: [{ x: 9, z: 3 }], cast: 0, swing: 0, mark: 0, shards: 0 },
  { leader: { x: 10.2, z: 2 }, allies: [{ x: 9, z: 3 }], cast: 0, swing: 0, mark: 0, shards: 0 },
);
check('a small shuffle is not a move', still.moved === false && still.towardDoor === false && still.picked === false);
const walked = signalsOf(
  { lx: 10, lz: 2, allies: [{ x: 9, z: 3 }], cast: 1, swing: 0, mark: 0, shards: 2 },
  { leader: { x: 12.4, z: 2.2 }, allies: [{ x: 11, z: 3.2 }], cast: 1, swing: 0, mark: 1, shards: 3 },
);
check('walking, a mark and a shard are noticed', walked.moved && walked.followed && walked.attacked && walked.picked && walked.towardDoor);

let state = { step: 0, elapsed: 0 };
state = tickStep(state, 0.4, { moved: true });
check('move waits out the short pause', state.step === 0 && state.done === false);
state = tickStep(state, 1.2, { moved: true });
check('move advances when the guardian walks', state.step === 1 && state.elapsed === 0);
state = tickStep({ step: 1, elapsed: 0 }, 6.3, {});
check('follow advances on the timer', state.step === 2);
state = tickStep({ step: 2, elapsed: 2 }, 0.2, { attacked: true });
check('a skill or a mark advances attack', state.step === 3);
state = tickStep({ step: 3, elapsed: 2 }, 0.2, { picked: true });
check('picking up a shard advances', state.step === 4);
state = tickStep({ step: 4, elapsed: 7 }, 0.1, {});
check('the door step can finish the coach', state.done === true && state.step === STEP_IDS.length);

const date = '2026-12-14';
const seed = dailyVaultSeed(date);
check('daily seed matches the vault formula', seed === hashSeed('vael-vault-' + date));
check('daily seed pin', seed === 3025069787);
const rooms = makeRooms(seed, 9, 0);
check('first chamber is still a fight of four', rooms[0].kind === 'fight' && rooms[0].pack.length === 4);
const score = vaultScore({
  chambers: 8, bosses: 1, kills: 12,
  shards: { ash: 3, bright: 1, lantern: 0 },
  ms: 180000, won: true, mode: 'daily',
});
check('score pin is unchanged', score === 2377);

const coachSrc = readFileSync(new URL('../js/coach.js', import.meta.url), 'utf8');
check('coach does not touch the ledger or the seed', !coachSrc.includes('submitDaily') && !coachSrc.includes('dailyVaultSeed') && !coachSrc.includes('fetch(') && !coachSrc.includes('analytics') && !coachSrc.includes('gtag'));
check('coach keeps the seen key', coachSrc.includes('vael.coach.seen'));

const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
check('run still uses dailyVaultSeed', main.includes('dailyVaultSeed(date)') && !main.includes("'vael-vault-"));
check('daily win still posts', main.includes('board.submitDaily(') && main.includes('submitScore(score, run.ms)'));
check('challenge still starts the daily vault', main.includes('function beginChallenge') && main.includes("startRun('daily', launch.date)"));
check('replay sits with how to play', html.includes('id="btn-replay"') && html.includes('Replay tutorial') && html.indexOf('btn-how') < html.indexOf('btn-replay') && html.indexOf('btn-replay') < html.indexOf('btn-credits'));
check('coach is offered from the chamber', main.includes('shouldShowCoach') && main.includes('offerCoach'));

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('coach checks passed');
