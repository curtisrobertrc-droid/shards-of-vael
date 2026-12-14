import { readFileSync } from 'node:fs';
import { AVATARS, fallbackLists } from '../js/board.js';
import {
  FALLBACK_ORIGIN, EXPIRED_TEXT, clampScore, formatScore, isListNickname, safeName, bannerText,
  canonicalDate, readLaunch, shareOutbound, shareBase, buildLink, shareChallenge,
} from '../js/challenge.js';
import { dailyVaultSeed, hashSeed, makeRooms } from '../js/data.js';

let failed = 0;
function check(name, cond, extra) {
  if (!cond) { failed++; console.error('FAIL', name, extra === undefined ? '' : extra); }
  else console.log('ok', name);
}

const lists = fallbackLists();
const marks = AVATARS;
const today = '2026-12-14';

check('clamp low', clampScore(-4) === 0 && clampScore('nope') === 0 && clampScore(12.9) === 12);
check('clamp high', clampScore(9999999999) === 999999999);
check('format', formatScore(12345) === '12,345' && formatScore(-2) === '0');
check('real dates only', canonicalDate('2026-12-14') === '2026-12-14' && canonicalDate('2026-13-40') === '' && canonicalDate('tomorrow') === '' && canonicalDate(' 2026-02-31 ') === '');

check('listed name', isListNickname('Brave Finch', lists, marks));
check('listed with mark', isListNickname('🦊 Brave Finch', lists, marks));
check('pair shape', isListNickname('Brave Finch', { adjectives: lists[0], nouns: lists[1] }));
check('rejects free text', !isListNickname('Cool Kid', lists, marks));
check('rejects unknown mark', !isListNickname('💀 Brave Finch', lists, marks));
check('rejects three words', !isListNickname('Brave Little Finch', lists, marks));
check('someone for junk', safeName('<img src=x>', lists, marks) === 'Someone');
check('banner uses the list', bannerText(34000, '🦊 Brave Finch', lists, marks) === '🦊 Brave Finch cleared today\'s vault with 34,000, beat it.');
check('banner hides free text', bannerText(10, 'Haxxor Kid', lists, marks) === 'Someone cleared today\'s vault with 10, beat it.' && bannerText(10, '<script>', lists, marks).indexOf('<') < 0);

const good = readLaunch('?date=2026-12-14&score=1840.9&nick=' + encodeURIComponent('🦊 Brave Finch'), today, lists, marks);
check('reads today', good && good.status === 'live' && good.date === today && good.score === 1840 && good.name === '🦊 Brave Finch');
check('banner copy', good.text === '🦊 Brave Finch cleared today\'s vault with 1,840, beat it.');

function expired(search) {
  const launch = readLaunch(search, today, lists, marks);
  const blob = JSON.stringify(launch);
  return launch && launch.status === 'expired' && launch.text === EXPIRED_TEXT && blob.indexOf('<') < 0 && blob.indexOf('Cool') < 0 && blob.indexOf('script') < 0 && blob.indexOf('tomorrow') < 0;
}
check('past day expires', expired('?date=2026-12-12&score=22000&nick=' + encodeURIComponent('🦊 Brave Finch')));
check('future day expires', expired('?date=2099-01-01&score=10&nick=Brave+Finch'));
check('invalid date expires', expired('?date=2026-13-40&score=10&nick=Brave+Finch'));
check('nonsense date expires', expired('?date=tomorrow&score=8&nick=' + encodeURIComponent('<script>alert(1)</script>')));
check('missing date expires', expired('?score=15&nick=' + encodeURIComponent('💀 <b>hi</b>')));
check('no score is not a challenge', readLaunch('?date=' + today + '&nick=Brave+Finch', today, lists, marks) === null);
check('junk nick is Someone', readLaunch('?date=' + today + '&score=15&nick=' + encodeURIComponent('💀 <b>hi</b>'), today, lists, marks).name === 'Someone');
check('junk nick is not drawn', readLaunch('?date=' + today + '&score=15&nick=' + encodeURIComponent('<img src=x>'), today, lists, marks).text.indexOf('<') < 0);

const web = buildLink({
  protocol: 'https:', origin: 'https://play.example', pathname: '/vael/',
  date: today, today, score: 34000.8, nick: '🦊 Brave Finch', lists, avatars: marks,
});
const webUrl = new URL(web);
check('https origin and path', webUrl.origin === 'https://play.example' && webUrl.pathname === '/vael/');
check('only three params', [...webUrl.searchParams.keys()].join(',') === 'date,score,nick');
check('clamped score in the link', webUrl.searchParams.get('score') === '34000');
check('london date in the link', webUrl.searchParams.get('date') === today);
check('no tracker params', !web.includes('utm') && !web.includes('netlify.app') && !web.includes('analytics'));
check('nick round trip', readLaunch(webUrl.search, today, lists, marks).name === '🦊 Brave Finch');

const junkLink = buildLink({
  protocol: 'https:', origin: 'https://play.example', pathname: '/',
  date: today, today, score: 10, nick: '<script>alert(1)</script>', lists, avatars: marks,
});
check('junk nick stays out of the link', junkLink.indexOf('script') < 0 && junkLink.indexOf('<') < 0 && junkLink.indexOf('nick=') < 0);

check('file origin falls back', shareBase({ protocol: 'file:', origin: 'null', pathname: '/tmp/index.html' }) === FALLBACK_ORIGIN);
const netlify = buildLink({
  protocol: 'https:', origin: 'https://vael.netlify.app', pathname: '/',
  date: today, today, score: 10, nick: 'Brave Finch', lists, avatars: marks,
});
check('netlify origin falls back', netlify.startsWith(FALLBACK_ORIGIN + '?') && netlify.indexOf('netlify.app') < 0);
check('y8 is copy only', shareOutbound('y8') === false && shareOutbound('') === true && shareOutbound('itch') === true);

let shared = 0;
let copied = '';
const y8 = await shareChallenge({
  protocol: 'https:', origin: 'https://www.y8.com', pathname: '/games/vael',
  date: today, today, score: 22000, nick: 'Brave Finch', lists, avatars: marks,
  portal: 'y8',
  navigator: {
    share() { shared++; return Promise.resolve(); },
    clipboard: { writeText(s) { copied = s; return Promise.resolve(); } },
  },
});
check('y8 never calls share', shared === 0 && y8.method === 'copy' && y8.ok && copied.indexOf('https://www.y8.com/games/vael?') === 0);
check('y8 link has no tracker', copied.indexOf('utm') < 0);

copied = '';
const webShare = await shareChallenge({
  protocol: 'http:', origin: 'http://127.0.0.1:8765', pathname: '/',
  date: today, today, score: 18000, nick: 'Brave Finch', lists, avatars: marks,
  portal: '',
  navigator: {
    share(data) {
      shared++;
      if (data.url.indexOf('utm') >= 0 || data.text.indexOf('<') >= 0) throw new Error('bad');
      if (!data.text.includes('Brave Finch cleared today\'s vault with 18,000')) throw new Error('copy');
      return Promise.resolve();
    },
    clipboard: { writeText() { copied = 'no'; return Promise.resolve(); } },
  },
});
check('web uses the share sheet', shared === 1 && webShare.method === 'share' && webShare.ok && copied === '');

const aborted = await shareChallenge({
  protocol: 'https:', origin: 'https://play.example', pathname: '/',
  date: today, today, score: 10, nick: 'Brave Finch', lists, avatars: marks,
  navigator: {
    share() { return Promise.reject(Object.assign(new Error('cancel'), { name: 'AbortError' })); },
    clipboard: { writeText() { copied = 'copied'; return Promise.resolve(); } },
  },
});
check('cancel does not copy', aborted.aborted === true && copied !== 'copied');

copied = '';
const fell = await shareChallenge({
  protocol: 'https:', origin: 'https://play.example', pathname: '/index.html',
  date: today, today, score: 10, nick: 'Brave Finch', lists, avatars: marks,
  navigator: {
    share() { return Promise.reject(new Error('unavailable')); },
    clipboard: { writeText(s) { copied = s; return Promise.resolve(); } },
  },
});
check('share failure copies the link', fell.method === 'copy' && fell.ok && copied.indexOf('score=10') > 0);

const fromLink = readLaunch('?date=' + today + '&score=34000&nick=Brave+Finch', today, lists, marks);
const seeded = dailyVaultSeed(fromLink.date);
const normal = dailyVaultSeed(today);
check('challenge date is that london day', fromLink.date === today && seeded === normal);
check('challenge seed matches the daily vault seed', seeded === hashSeed('vael-vault-' + today));
const roomsA = makeRooms(seeded, 9, 0);
const roomsB = makeRooms(normal, 9, 0);
check('challenge rooms match the daily vault', JSON.stringify(roomsA) === JSON.stringify(roomsB));
check('seed is not zero', seeded > 0);
console.log('daily vault seed', seeded);

const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
check('run uses dailyVaultSeed', main.includes('dailyVaultSeed(date)') && !main.includes("'vael-vault-"));
check('results button is daily', main.includes('id="end-challenge"') && main.includes('Challenge a friend'));
check('notice board copy is untouched', main.includes('No guardians on today’s ledger yet. Run the daily vault.') && main.includes('board.submitDaily('));

if (failed) {
  console.error(failed + ' failed');
  process.exit(1);
}
console.log('challenge checks passed');
