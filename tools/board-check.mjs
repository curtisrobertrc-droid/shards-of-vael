import { readFileSync } from 'node:fs';
import { createBoard } from '../js/board.js';
import { londonDate } from '../js/data.js';

let failed = 0;
function check(name, cond, extra) {
  if (!cond) { failed++; console.error('FAIL', name, extra === undefined ? '' : extra); }
  else console.log('ok', name);
}

const messages = [];
globalThis.window = globalThis;
window.parent = { postMessage(data) { messages.push(data); } };
globalThis.location = { search: '', hostname: 'vael.test' };
globalThis.document = { referrer: '' };

const calls = [];
function stub(handler) {
  globalThis.fetch = async (url, init) => {
    const hit = { url: String(url), method: (init && init.method) || 'GET', body: init && init.body ? JSON.parse(init.body) : null };
    calls.push(hit);
    if (String(url).includes('deadspan-arcade') && !handler) throw new Error('live ledger called');
    return handler(hit);
  };
}
function ok(data) {
  return { ok: true, status: 200, json: async () => data };
}

const board = createBoard();
const fields = { nickname: 'Brave Finch', avatar: '🦊', score: 1840.9, runMs: 1500.2 };

stub(() => ok({ entries: [] }));
const summer = new Date('2026-06-14T23:30:00Z');
const winter = new Date('2026-12-12T00:30:00Z');
check('london summer is the next dawn', londonDate(summer) === '2026-06-15');
check('london winter stays on the utc day', londonDate(winter) === '2026-12-12');

const posted = await board.submitDaily(fields, summer);
check('daily date is london', posted.date === '2026-06-15');
check('both posts happen', calls.length === 2 && calls.every((c) => c.method === 'POST' && c.url.endsWith('/api/scores')));
const weekBody = calls[0].body;
const dayBody = calls[1].body;
check('week post has no period or date', weekBody.game === 'vael' && !('period' in weekBody) && !('date' in weekBody) && !('avatar' in weekBody));
check('week post keeps the score', weekBody.nickname === 'Brave Finch' && weekBody.score === 1840 && weekBody.runMs === 1500 && weekBody.platform === 'web');
check('day post is the same score for that dawn', dayBody.period === 'day' && dayBody.date === '2026-06-15' && dayBody.score === 1840 && dayBody.nickname === 'Brave Finch' && dayBody.avatar === '🦊');
check('arcade hears the win once', messages.length === 1 && messages[0].type === 'deadspan-arcade:score' && messages[0].score === 1840);
check('week result ok', posted.week.ok === true && posted.day.ok === true);

calls.length = 0;
messages.length = 0;
let n = 0;
stub((hit) => {
  n += 1;
  if (n === 1) return { ok: false, status: 400, json: async () => ({ ok: false, error: 'Score is not allowed for this game' }) };
  return ok({ ok: true });
});
const partial = await board.submitDaily(fields, winter);
check('day post still goes out when the week post is refused', calls.length === 2 && calls[1].body.period === 'day' && calls[1].body.date === '2026-12-12');
check('a refused week post does not ping the arcade', messages.length === 0 && partial.week.ok === false && partial.day.ok === true);

calls.length = 0;
const bad = await board.submit({ nickname: 'Brave Finch', avatar: '🦊', score: 10, runMs: 10, period: 'day', date: 'tomorrow' });
check('bad day date is not posted', bad.ok === false && calls.length === 0);

calls.length = 0;
const free = await board.submit({ nickname: 'Cool Kid', avatar: '🦊', score: 10, runMs: 10 });
check('free text nickname is not posted', free.ok === false && calls.length === 0);

calls.length = 0;
stub((hit) => ok(hit.url.includes('period=day')
  ? { game: 'vael', period: 'day', date: '2026-06-15', entries: [{ nickname: 'Swift Fox', avatar: '🦉', score: 20.2 }] }
  : { game: 'vael', period: 'week', weekKey: '2026-W24', entries: [] }));

const dayBoard = await board.scores('day', londonDate(summer));
check('today read uses the london date', calls[0].url === 'https://deadspan-arcade.curtis-robert-rc.workers.dev/api/scores?game=vael&period=day&date=2026-06-15&limit=20');
check('today read keeps the mark', dayBoard.ok && dayBoard.date === '2026-06-15' && dayBoard.entries[0].nickname === 'Swift Fox' && dayBoard.entries[0].avatar === '🦉' && dayBoard.entries[0].score === 20);

calls.length = 0;
const skipped = await board.scores('day', 'not-a-date');
check('bad today date does not fetch', skipped.ok === false && calls.length === 0);

calls.length = 0;
const week = await board.scores('week');
check('week url unchanged', week.ok && calls[0].url === 'https://deadspan-arcade.curtis-robert-rc.workers.dev/api/scores?game=vael&period=week&limit=20' && week.weekKey === '2026-W24');

calls.length = 0;
const all = await board.scores('all', '2026-06-15');
check('all time url has no date', all.ok && calls[0].url === 'https://deadspan-arcade.curtis-robert-rc.workers.dev/api/scores?game=vael&period=all&limit=20');

calls.length = 0;
await board.scores('month');
check('unknown period still means this week', calls[0].url.includes('period=week') && !calls[0].url.includes('date='));

calls.length = 0;
const today = await board.scores('day');
check('omitted today date follows london now', calls[0].url.includes('date=' + londonDate()) && today.ok);

const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
check('three tabs', main.includes('>Today<') && main.includes('>This week<') && main.includes('>All time<'));
check('today empty copy', main.includes('No guardians on today’s ledger yet. Run the daily vault.'));
check('week empty copy', main.includes("No scores for ${r.weekKey || 'this week'} yet."));
check('all time empty copy', main.includes('No guardians on the all-time ledger yet.'));
check('refusal copy', main.includes("The ledger refused this score. It's saved on this device.") && !main.includes('deadspan and outpost') && !main.includes('allow-list'));
check('daily win posts through submitDaily', main.includes('board.submitDaily('));

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('all passed');
