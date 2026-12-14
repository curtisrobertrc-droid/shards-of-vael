// Challenge-a-friend links.
// Names shown for a challenge come only from the shared leaderboard word lists,
// plus a fixed guardian mark when that mark is one of ours.
// Nothing here reads or draws free text from the address bar.

export const FALLBACK_ORIGIN = 'https://deadspan-arcade.curtis-robert-rc.workers.dev';
export const EXPIRED_TEXT = 'This challenge has expired.';

const WORD_RE = /^[\p{L}][\p{L}'-]{0,20}$/u;

export function clampScore(n) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v) || v < 0) return 0;
  return v > 999999999 ? 999999999 : v;
}

export function formatScore(n) {
  return String(clampScore(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function asWords(words) {
  if (!words) return null;
  if (Array.isArray(words) && words.length >= 2 && Array.isArray(words[0]) && Array.isArray(words[1])) {
    return { adjectives: words[0], nouns: words[1] };
  }
  if (typeof words === 'object' && Array.isArray(words.adjectives) && Array.isArray(words.nouns)) {
    return { adjectives: words.adjectives, nouns: words.nouns };
  }
  return null;
}

function wordOk(part, list) {
  return typeof part === 'string' && part.length <= 32 && WORD_RE.test(part) && list.includes(part);
}

function avatarOf(mark, avatars) {
  if (!mark || !Array.isArray(avatars)) return '';
  return avatars.includes(mark) ? mark : '';
}

// A nickname is safe to show only when it is exactly two words from the loaded lists.
// A leading mark is kept only when it is one of the fixed guardian marks.
export function parseListedNick(name, words, avatars) {
  const lists = asWords(words);
  if (!lists || typeof name !== 'string') return null;
  const raw = name.trim();
  if (!raw || raw.length > 64) return null;
  let parts = raw.split(/\s+/);
  let avatar = '';
  if (parts.length === 3) {
    avatar = avatarOf(parts[0], avatars);
    if (!avatar) return null;
    parts = parts.slice(1);
  }
  if (parts.length !== 2) return null;
  if (!wordOk(parts[0], lists.adjectives) || !wordOk(parts[1], lists.nouns)) return null;
  return { avatar, nickname: parts[0] + ' ' + parts[1] };
}

export function isListNickname(name, words, avatars) {
  return !!parseListedNick(name, words, avatars);
}

export function safeName(name, words, avatars) {
  const parsed = parseListedNick(name, words, avatars);
  if (!parsed) return 'Someone';
  return parsed.avatar ? parsed.avatar + ' ' + parsed.nickname : parsed.nickname;
}

export function bannerText(score, name, words, avatars) {
  return safeName(name, words, avatars) + ' cleared today\'s vault with ' + formatScore(score) + ', beat it.';
}

// A calendar day, or '' when the text is not a real YYYY-MM-DD.
export function canonicalDate(raw) {
  const s = String(raw == null ? '' : raw).trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return '';
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
  return s;
}

// Live only when the link names today's London date. Any other day is expired.
// The returned text never contains free text from the link.
export function readLaunch(search, today, words, avatars) {
  let raw = String(search || '');
  if (raw.charAt(0) === '?') raw = raw.slice(1);
  const q = new URLSearchParams(raw);
  if (!q.has('score')) return null;
  const todayOk = canonicalDate(today);
  const date = canonicalDate(q.get('date'));
  const score = clampScore(q.get('score'));
  if (!todayOk || date !== todayOk) return { status: 'expired', text: EXPIRED_TEXT };
  const nick = q.get('nick');
  const safeNick = typeof nick === 'string' ? nick.slice(0, 64) : '';
  return {
    status: 'live',
    date,
    score,
    name: safeName(safeNick, words, avatars),
    text: bannerText(score, safeNick, words, avatars),
  };
}

// The Y8 zip only sets window.VAEL_PORTAL. It never navigates away, so a challenge
// there copies the link and does not call navigator.share.
export function shareOutbound(portal) {
  return String(portal || '') !== 'y8';
}

export function shareBase(loc) {
  const source = loc || {};
  const protocol = String(source.protocol || '');
  const origin = String(source.origin || '');
  let path = String(source.pathname || '');
  if (!path) path = '/';
  if (path.charAt(0) !== '/') path = '/' + path;
  const http = protocol === 'http:' || protocol === 'https:';
  if (http && /^https?:\/\/[^/?#]+$/i.test(origin) && !/netlify\.app/i.test(origin)) return origin + path;
  return FALLBACK_ORIGIN;
}

export function buildLink(env) {
  env = env || {};
  const q = new URLSearchParams();
  const date = canonicalDate(env.date) || canonicalDate(env.today);
  if (date) q.set('date', date);
  q.set('score', String(clampScore(env.score)));
  const parsed = parseListedNick(env.nick, env.lists, env.avatars);
  if (parsed) q.set('nick', parsed.avatar ? parsed.avatar + ' ' + parsed.nickname : parsed.nickname);
  return shareBase(env) + '?' + q.toString();
}

function fallbackCopy(link) {
  try {
    if (typeof document === 'undefined') return false;
    const el = document.createElement('textarea');
    el.value = link;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return !!ok;
  } catch (e) { return false; }
}

function writeText(link, nav, custom) {
  function via(fn) {
    try {
      return Promise.resolve(fn(link)).then(() => true, () => fallbackCopy(link));
    } catch (e) { return Promise.resolve(fallbackCopy(link)); }
  }
  if (typeof custom === 'function') return via(custom);
  if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
    return via((s) => nav.clipboard.writeText(s));
  }
  return Promise.resolve(fallbackCopy(link));
}

export function shareChallenge(env) {
  env = env || {};
  const link = buildLink(env);
  const text = bannerText(env.score, env.nick, env.lists, env.avatars);
  const nav = env.navigator || null;
  function copied() {
    return writeText(link, nav, env.writeText).then((ok) => ({ method: 'copy', ok: !!ok, link }));
  }
  if (!shareOutbound(env.portal) || !nav || typeof nav.share !== 'function') return copied();
  let pending;
  try { pending = nav.share({ title: 'Shards of Vael', text, url: link }); }
  catch (e) { return copied(); }
  return Promise.resolve(pending).then(() => ({ method: 'share', ok: true, link }), (err) => {
    if (err && err.name === 'AbortError') return { method: 'share', ok: false, aborted: true, link };
    return copied();
  });
}
