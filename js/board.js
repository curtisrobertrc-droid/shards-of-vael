// Deadspan Arcade leaderboard client, same shape as Deadspan: Outpost.
// Nicknames are two words from the arcade lists. No free-text names.
// Game id is 'vael'.
// A daily vault win is posted twice. The first post has no period and fills
// this week and all time. The second post is period 'day' with the London
// date, which is the only write that reaches today's board.

import { londonDate } from './data.js';

export const ARCADE_URL = 'https://deadspan-arcade.curtis-robert-rc.workers.dev';
export const GAME_ID = 'vael';
const NICK_KEY = 'vael_nick_v1';
const MAX_SCORE = 99999999;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const FALLBACK_ADJECTIVES = ['Amber', 'Bold', 'Brave', 'Bright', 'Calm', 'Cloudy', 'Cosy', 'Cosmic', 'Dusty', 'Gentle', 'Golden', 'Happy', 'Kind', 'Lucky', 'Lunar', 'Merry', 'Misty', 'Nimble', 'Plucky', 'Quiet', 'Rapid', 'Rusty', 'Silver', 'Starry', 'Sunny', 'Swift', 'Tiny', 'Velvet', 'Warm', 'Wild'];
const FALLBACK_NOUNS = ['Badger', 'Beacon', 'Birch', 'Bunny', 'Clover', 'Comet', 'Deer', 'Duck', 'Finch', 'Fox', 'Frog', 'Heron', 'Lantern', 'Maple', 'Marble', 'Mole', 'Moth', 'Mouse', 'Newt', 'Otter', 'Pebble', 'Pigeon', 'Pippin', 'Robin', 'Sparrow', 'Squirrel', 'Starling', 'Turtle', 'Willow', 'Wren'];
export const AVATARS = ['🦊', '🦉', '🐢', '🦌', '🐝', '🌟', '🍀', '🌙', '🐦', '🐰'];
const WORD_RE = /^[\p{L}][\p{L}'-]{0,20}$/u;

export function cleanWordList(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const raw of list) {
    const w = String(raw == null ? '' : raw).trim();
    if (!WORD_RE.test(w) || out.includes(w)) continue;
    out.push(w);
    if (out.length >= 80) break;
  }
  return out;
}

export function listsFromPayload(data) {
  const pair = (a, b) => {
    const A = cleanWordList(a);
    const B = cleanWordList(b);
    return A.length && B.length ? [A, B] : [];
  };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const words = data.words && typeof data.words === 'object' ? data.words : data;
  const adj = words.adjectives || words.adjs || words.left;
  const noun = words.nouns || words.right;
  if (Array.isArray(adj) && Array.isArray(noun)) return pair(adj, noun);
  return [];
}

export function fallbackLists() {
  return [FALLBACK_ADJECTIVES.slice(), FALLBACK_NOUNS.slice()];
}

export function nicknameFromLists(lists, current, rng = Math.random) {
  const [a, b] = lists && lists.length >= 2 ? lists : fallbackLists();
  let nickname = '';
  let avatar = AVATARS[0];
  for (let i = 0; i < 12 && (!nickname || nickname === current); i++) {
    nickname = `${a[Math.floor(rng() * a.length)]} ${b[Math.floor(rng() * b.length)]}`;
    avatar = AVATARS[Math.floor(rng() * AVATARS.length)];
  }
  return { nickname, avatar };
}

export function isListedNickname(name, lists) {
  if (typeof name !== 'string') return false;
  const parts = name.split(' ');
  if (parts.length !== 2) return false;
  const [a, b] = lists && lists.length >= 2 ? lists : [];
  return !!a && a.includes(parts[0]) && !!b && b.includes(parts[1]);
}

export function readNick() {
  try {
    const o = JSON.parse(localStorage.getItem(NICK_KEY) || 'null');
    if (!o || typeof o.nickname !== 'string') return null;
    return { nickname: o.nickname, avatar: AVATARS.includes(o.avatar) ? o.avatar : AVATARS[0] };
  } catch (e) { return null; }
}

export function writeNick(nick) {
  try { localStorage.setItem(NICK_KEY, JSON.stringify({ nickname: nick.nickname, avatar: nick.avatar || '' })); } catch (e) { /* ignore */ }
}

export function platformOf() {
  const q = new URLSearchParams(location.search);
  const host = (location.hostname + ' ' + document.referrer).toLowerCase();
  if (q.get('arcade') === '1' || host.includes('deadspan-arcade')) return 'arcade';
  if (window.VAEL_PORTAL === 'y8' || host.includes('y8.com')) return 'y8';
  if (host.includes('itch.io') || host.includes('itch.zone')) return 'itch';
  return 'web';
}

function buildBody({ nickname, avatar, score, runMs, period, date }) {
  const body = {
    game: GAME_ID,
    nickname: String(nickname || ''),
    score: Math.max(0, Math.min(MAX_SCORE, score | 0)),
    platform: platformOf(),
    runMs: Math.max(0, Math.min(24 * 60 * 60 * 1000, runMs | 0)),
  };
  // Week and all-time accept only a character:color portrait, so a guardian
  // mark on that post is refused and the score never lands. Today's bucket
  // accepts the mark. It rides on the day post only.
  const day = period === 'day' && DATE_RE.test(String(date || ''));
  if (day) {
    body.period = 'day';
    body.date = String(date);
    if (AVATARS.includes(avatar)) body.avatar = avatar;
  }
  return body;
}

async function fetchJson(url, opts, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, Object.assign({}, opts, { signal: ctrl.signal }));
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok || (data && data.ok === false)) {
      return { ok: false, status: res.status, error: (data && data.error) || ('The ledger answered ' + res.status), data };
    }
    return { ok: true, data };
  } catch (e) {
    return { ok: false, status: 0, error: 'The shared ledger did not answer.' };
  } finally { clearTimeout(timer); }
}

export function createBoard() {
  let lists = fallbackLists();
  return {
    lists: () => lists,
    async loadWords() {
      const r = await fetchJson(`${ARCADE_URL}/api/nickname-words`, { cache: 'no-store' }, 5000);
      const next = r.ok ? listsFromPayload(r.data) : [];
      if (next.length === 2) lists = next;
      return lists;
    },
    async scores(period, date) {
      const p = period === 'all' ? 'all' : period === 'day' ? 'day' : 'week';
      let url = `${ARCADE_URL}/api/scores?game=${GAME_ID}&period=${p}`;
      if (p === 'day') {
        const day = date == null ? londonDate() : String(date);
        if (!DATE_RE.test(day)) return { ok: false, entries: [], error: 'Date must be YYYY-MM-DD' };
        url += `&date=${day}`;
      }
      url += '&limit=20';
      const r = await fetchJson(url, { cache: 'no-store' }, 5000);
      if (!r.ok) return { ok: false, entries: [], error: r.error, unsupported: /not supported/i.test(r.error || '') };
      const entries = Array.isArray(r.data.entries) ? r.data.entries : [];
      return {
        ok: true,
        weekKey: r.data.weekKey || '',
        date: r.data.date || '',
        entries: entries.slice(0, 20).map((e) => ({
          nickname: String(e.nickname || 'Guardian').slice(0, 48),
          avatar: e.avatar ? String(e.avatar).slice(0, 8) : '',
          score: Math.floor(Number(e.score)) || 0,
        })),
      };
    },
    async submit(fields) {
      if (fields && fields.period === 'day' && !DATE_RE.test(String(fields.date || ''))) {
        return { ok: false, error: 'Date must be YYYY-MM-DD' };
      }
      const body = buildBody(fields || {});
      if (!isListedNickname(body.nickname, lists) || body.score <= 0) return { ok: false, error: 'Pick a nickname from the word list first.' };
      const r = await fetchJson(`${ARCADE_URL}/api/scores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }, 5000);
      if (!r.ok) return { ok: false, error: r.error, unsupported: /not supported/i.test(r.error || '') };
      if (!body.period) {
        try {
          if (window.parent !== window) window.parent.postMessage({ type: 'deadspan-arcade:score', score: body.score }, '*');
        } catch (e) { /* ignore */ }
      }
      return { ok: true };
    },
    async submitDaily(fields, now) {
      const date = londonDate(now);
      const base = {
        nickname: fields && fields.nickname,
        avatar: fields && fields.avatar,
        score: fields && fields.score,
        runMs: fields && fields.runMs,
      };
      const week = await this.submit(base);
      const day = await this.submit(Object.assign({}, base, { period: 'day', date }));
      return { week, day, date };
    },
  };
}
