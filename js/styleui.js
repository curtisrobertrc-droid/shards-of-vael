/* Style shop and the free season pass. Drawn with the game's own fonts.
   Gleams are not for sale. Cosmetics do not change the fight. */

import { snd } from './audio.js';
import * as Shop from './shop.js';

const SQUAD = [
  { name: 'Warden', cape: 0x16324f, tint: 0x9eb4c8 },
  { name: 'Edda', cape: 0x9a1c14, tint: 0xf09080 },
  { name: 'Pip', cape: 0x2c6a34, tint: 0xf0c868 },
  { name: 'Caldus', cape: 0xd4a84a, tint: 0xf6e0a8 },
];
const TABS = [
  ['featured', 'Featured'],
  ['armour', 'Armour'],
  ['trail', 'Trails'],
  ['crest', 'Crests'],
  ['frame', 'Frames'],
];

let root = null;
let view = 'shop';
let tab = 'featured';
let previewId = null;
let hooks = { onChange() {}, onClose() {} };
let onKey = null;

function css(n, fallback) {
  if (n == null || !isFinite(+n)) return fallback || '#c8c4bc';
  return '#' + (Number(n) >>> 0).toString(16).padStart(6, '0');
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function rarity(item) {
  return (item && Shop.RAR[item.r]) || { n: 'Cloth', c: '#e6dcc8' };
}

function crestSVG(style, size) {
  const s = size || 28;
  const ink = '#e2c27a';
  let body = '';
  if (style === 'thorn') body = `<path d="M${s * 0.5} ${s * 0.12} L${s * 0.62} ${s * 0.42} L${s * 0.88} ${s * 0.38} L${s * 0.66} ${s * 0.58} L${s * 0.74} ${s * 0.88} L${s * 0.5} ${s * 0.68} L${s * 0.26} ${s * 0.88} L${s * 0.34} ${s * 0.58} L${s * 0.12} ${s * 0.38} L${s * 0.38} ${s * 0.42} Z" fill="${ink}"/>`;
  else if (style === 'dawn') body = `<circle cx="${s * 0.5}" cy="${s * 0.62}" r="${s * 0.22}" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${s * 0.5} ${s * 0.1} V${s * 0.28} M${s * 0.22} ${s * 0.28} L${s * 0.34} ${s * 0.4} M${s * 0.78} ${s * 0.28} L${s * 0.66} ${s * 0.4}" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'lantern') body = `<path d="M${s * 0.38} ${s * 0.16} H${s * 0.62} L${s * 0.7} ${s * 0.4} V${s * 0.72} L${s * 0.5} ${s * 0.88} L${s * 0.3} ${s * 0.72} V${s * 0.4} Z" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${s * 0.5} ${s * 0.4} V${s * 0.68}" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'well') body = `<circle cx="${s * 0.5}" cy="${s * 0.5}" r="${s * 0.28}" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${s * 0.5}" cy="${s * 0.5}" r="${s * 0.08}" fill="${ink}"/>`;
  else if (style === 'bell') body = `<path d="M${s * 0.5} ${s * 0.12} C${s * 0.72} ${s * 0.12} ${s * 0.78} ${s * 0.48} ${s * 0.78} ${s * 0.62} H${s * 0.22} C${s * 0.22} ${s * 0.48} ${s * 0.28} ${s * 0.12} ${s * 0.5} ${s * 0.12} Z" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${s * 0.5}" cy="${s * 0.74}" r="${s * 0.06}" fill="${ink}"/>`;
  else if (style === 'saint') body = `<path d="M${s * 0.5} ${s * 0.14} L${s * 0.58} ${s * 0.42} H${s * 0.86} L${s * 0.64} ${s * 0.58} L${s * 0.72} ${s * 0.86} L${s * 0.5} ${s * 0.68} L${s * 0.28} ${s * 0.86} L${s * 0.36} ${s * 0.58} L${s * 0.14} ${s * 0.42} H${s * 0.42} Z" fill="${ink}"/>`;
  else if (style === 'twin') body = `<circle cx="${s * 0.36}" cy="${s * 0.5}" r="${s * 0.16}" fill="none" stroke="${ink}" stroke-width="2"/><circle cx="${s * 0.64}" cy="${s * 0.5}" r="${s * 0.16}" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'crown') body = `<path d="M${s * 0.16} ${s * 0.7} L${s * 0.24} ${s * 0.32} L${s * 0.4} ${s * 0.52} L${s * 0.5} ${s * 0.22} L${s * 0.6} ${s * 0.52} L${s * 0.76} ${s * 0.32} L${s * 0.84} ${s * 0.7} Z" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'four') {
    const dots = [[0.32, 0.32], [0.68, 0.32], [0.32, 0.68], [0.68, 0.68]];
    body = dots.map(([x, y]) => `<rect x="${s * x - s * 0.08}" y="${s * y - s * 0.08}" width="${s * 0.16}" height="${s * 0.16}" transform="rotate(45 ${s * x} ${s * y})" fill="${ink}"/>`).join('');
  } else body = `<circle cx="${s * 0.5}" cy="${s * 0.5}" r="${s * 0.22}" fill="none" stroke="${ink}" stroke-width="2"/><path d="M${s * 0.5} ${s * 0.5} L${s * 0.5} ${s * 0.22} M${s * 0.5} ${s * 0.5} L${s * 0.72} ${s * 0.62} M${s * 0.5} ${s * 0.5} L${s * 0.28} ${s * 0.62}" stroke="${ink}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true">${body}</svg>`;
}

function swatch(item) {
  if (!item) return '';
  if (item.cat === 'armour') {
    const tint = css(item.tint);
    const cape = css(item.cape);
    return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <path d="M32 10 L54 28 L46 58 L18 58 L10 28 Z" fill="${cape}"/>
      <path d="M24 22 H40 L44 48 H20 Z" fill="${tint}"/>
      <path d="M28 16 H36 V24 H28 Z" fill="${tint}"/>
    </svg>`;
  }
  if (item.cat === 'trail') {
    const c = css(item.color, '#e2c27a');
    return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
      <circle cx="14" cy="40" r="4" fill="${c}" opacity="0.45"/>
      <circle cx="26" cy="30" r="6" fill="${c}" opacity="0.7"/>
      <circle cx="40" cy="24" r="8" fill="${c}" opacity="0.9"/>
      <rect x="46" y="14" width="5" height="28" rx="1" fill="#f3ead7" transform="rotate(18 48 28)"/>
    </svg>`;
  }
  if (item.cat === 'crest' || item.badge) return crestSVG(item.style || 'mill', 64);
  return frameSVG(item.style || 'arch', 64);
}

function frameSVG(style, size) {
  const s = size || 64;
  const ink = '#e2c27a';
  let shape = `<rect x="8" y="8" width="${s - 16}" height="${s - 16}" rx="8" fill="none" stroke="${ink}" stroke-width="3"/>`;
  if (style === 'iron') shape = `<rect x="8" y="8" width="${s - 16}" height="${s - 16}" fill="none" stroke="${ink}" stroke-width="2"/><rect x="14" y="14" width="${s - 28}" height="${s - 28}" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'filigree') shape = `<rect x="8" y="8" width="${s - 16}" height="${s - 16}" rx="4" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="4 3"/>`;
  else if (style === 'ring' || style === 'well') shape = `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 10}" fill="none" stroke="${ink}" stroke-width="3"/>`;
  else if (style === 'thorn') shape = `<path d="M8 ${s / 2} L${s / 2} 8 L${s - 8} ${s / 2} L${s / 2} ${s - 8} Z" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'points') shape = `<path d="M${s / 2} 6 L${s - 6} ${s / 2} L${s / 2} ${s - 6} L6 ${s / 2} Z" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'bell') shape = `<path d="M10 ${s - 12} V${s * 0.4} Q${s / 2} 6 ${s - 10} ${s * 0.4} V${s - 12} Z" fill="none" stroke="${ink}" stroke-width="2"/>`;
  else if (style === 'reliquary') shape = `<rect x="8" y="8" width="${s - 16}" height="${s - 16}" fill="none" stroke="${ink}" stroke-width="4"/><rect x="16" y="16" width="${s - 32}" height="${s - 32}" fill="none" stroke="${ink}" stroke-width="1.5"/>`;
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true">${shape}<rect x="${s * 0.38}" y="${s * 0.34}" width="${s * 0.24}" height="${s * 0.28}" fill="#c8b89a"/></svg>`;
}

function figure(who, look) {
  const tint = css(look.tint != null ? look.tint : who.tint);
  const cape = css(look.cape != null ? look.cape : who.cape);
  const trail = look.trailColor != null ? css(look.trailColor) : '#e2c27a';
  const trailOn = look.trailColor != null;
  const frame = look.frameStyle || '';
  const crest = look.crestStyle ? crestSVG(look.crestStyle, 22) : '';
  const frameBox = frame === 'ring' || frame === 'well'
    ? `<circle cx="43" cy="58" r="36" fill="none" stroke="#e2c27a" stroke-width="2"/>`
    : frame === 'iron'
      ? `<rect x="8" y="10" width="70" height="96" fill="none" stroke="#e2c27a" stroke-width="2"/><rect x="12" y="14" width="62" height="88" fill="none" stroke="#e2c27a" stroke-width="1"/>`
      : frame === 'points' || frame === 'thorn'
        ? `<path d="M43 6 L78 58 L43 112 L8 58 Z" fill="none" stroke="#e2c27a" stroke-width="2"/>`
        : frame
          ? `<rect x="8" y="8" width="70" height="100" rx="${frame === 'reliquary' ? 2 : 10}" fill="none" stroke="#e2c27a" stroke-width="${frame === 'reliquary' ? 4 : 2}"/>`
          : '';
  const motes = trailOn
    ? `<circle cx="18" cy="78" r="3" fill="${trail}" opacity="0.4"/><circle cx="24" cy="64" r="4" fill="${trail}" opacity="0.65"/><circle cx="30" cy="52" r="5" fill="${trail}" opacity="0.9"/>`
    : '';
  return `<figure class="guard">
    <div class="gbody">
    <svg viewBox="0 0 86 120" width="100%" height="100%" aria-hidden="true">
      ${frameBox}
      <ellipse cx="43" cy="110" rx="18" ry="4" fill="#000" opacity="0.35"/>
      <path d="M43 40 L68 104 L18 104 Z" fill="${cape}"/>
      <rect x="31" y="44" width="24" height="36" rx="3" fill="${tint}"/>
      <rect x="33" y="22" width="20" height="18" rx="8" fill="${tint}"/>
      <rect x="36" y="28" width="14" height="4" fill="#1a120c" opacity="0.55"/>
      <rect x="58" y="48" width="4" height="30" rx="1" fill="#f3ead7" transform="rotate(16 60 62)"/>
      ${motes}
    </svg>
    <span class="gcrest">${crest}</span>
    </div>
    <figcaption>${esc(who.name)}</figcaption>
  </figure>`;
}

function lookFor(item) {
  const look = Shop.present();
  if (!item) return look;
  if (item.cat === 'armour') {
    look.tint = item.tint;
    look.cape = item.cape;
    look.armour = item.id;
  } else if (item.cat === 'trail') {
    look.trailColor = item.color;
    look.trailStyle = item.style;
    look.trail = item.id;
  } else if (item.cat === 'crest') {
    look.crestStyle = item.style || 'mill';
    look.crestId = item.id;
    look.crest = item.id;
    look.fourfold = item.id === 'fourfold';
  } else if (item.cat === 'frame') {
    look.frameStyle = item.style || 'arch';
    look.frame = item.id;
  }
  return look;
}

function rows() {
  const today = Shop.londonDate(new Date());
  if (tab === 'featured') return Shop.featured(today);
  const ownedPass = Shop.rackItems(tab);
  return ownedPass;
}

function priceHTML(q) {
  if (!q || q.owned) return `<div class="sprice"><b>Yours</b></div>`;
  if (q.blocked) return `<div class="sprice"><b>Not for sale</b></div>`;
  const now = Shop.fmt(q.price);
  if (q.daily && q.full && q.full !== q.price) {
    return `<div class="sprice"><s>${esc(Shop.fmt(q.full))}</s><b>${esc(now)}</b><em>-25%</em></div>`;
  }
  return `<div class="sprice"><b>${esc(now)}</b><span class="unit">Gleams</span></div>`;
}

function paintSquad(item) {
  const look = lookFor(item);
  const squad = root.querySelector('#at-squad');
  squad.innerHTML = SQUAD.map((who) => figure(who, look)).join('');
  const blurb = root.querySelector('#at-blurb');
  if (item) blurb.textContent = 'Previewing ' + item.name + '. ' + (item.blurb || 'Cosmetic only.');
  else blurb.textContent = 'The squad, as they stand. Cloth and light only. The vault does not change.';
}

function paintFourfold() {
  const btn = root.querySelector('#at-four');
  const lit = Shop.fourfoldLit();
  const worn = Shop.loadShop().eq.crest === 'fourfold';
  btn.classList.toggle('locked', !lit);
  btn.classList.toggle('worn', !!worn);
  const state = !lit ? 'Locked' : worn ? 'Worn' : 'Ready';
  const line = !lit
    ? 'It lights when this squad has walked all four games.'
    : worn
      ? 'Worn on the pauldron. Take it off, or leave it.'
      : 'Ready to wear. It changes the crest, and nothing else.';
  btn.innerHTML = `<span class="ff-mark">${crestSVG('four', 36)}</span><span class="ff-copy"><b>Fourfold Vigil</b><i>${esc(state)}</i><em>${esc(line)}</em></span>`;
}

function paintShop() {
  const today = Shop.londonDate(new Date());
  root.dataset.view = 'shop';
  root.querySelector('.at-title').textContent = 'Style shop';
  root.querySelector('#at-switch').textContent = 'Season';
  root.querySelector('#at-bal').textContent = Shop.fmt(Shop.balance());
  const tabs = root.querySelector('#at-tabs');
  tabs.innerHTML = TABS.map(([id, name]) => `<button type="button" data-tab="${id}" class="${id === tab ? 'on' : ''}">${name}</button>`).join('');
  tabs.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => { tab = b.dataset.tab; previewId = null; paintShop(); };
  });
  const list = rows();
  if (!previewId && list[0]) previewId = list[0].id;
  if (previewId && !list.some((it) => it.id === previewId) && tab !== 'featured') {
    /* keep preview even if the rack changed */
  }
  const item = previewId ? Shop.find(previewId) : null;
  paintSquad(item && (tab === 'featured' || item.cat === tab || item.badge) ? item : (list[0] || null));
  if (!item && list[0]) previewId = list[0].id;
  paintFourfold();
  const note = root.querySelector('#at-note');
  if (tab === 'featured') {
    const ms = Shop.msUntilMidnight(new Date());
    const hh = Math.floor(ms / 3600000);
    const mm = Math.floor((ms % 3600000) / 60000);
    note.textContent = 'Refreshes in ' + hh + 'h ' + String(mm).padStart(2, '0') + 'm. The same four for every squad. Legendaries are only sold here.';
  } else {
    note.textContent = 'Prices are fixed. Gleams are earned in the vault. They are not for sale.';
  }
  const wide = typeof matchMedia === 'function' && matchMedia('(min-width: 801px)').matches;
  root.dataset.fill = wide && list.length > 0 && list.length <= 4 ? '1' : '0';
  const grid = root.querySelector('#at-grid');
  grid.innerHTML = list.map((it) => {
    const q = Shop.quote(it.id, today);
    const rar = rarity(it);
    const worn = Shop.loadShop().eq[it.cat] === it.id;
    let action = 'Buy ' + Shop.fmt(q.price);
    if (q.owned) action = worn ? 'Take off' : 'Wear';
    else if (q.short) action = 'Short ' + Shop.fmt(q.short);
    const meta = rar.n + ' ' + (Shop.CATS[it.cat] ? Shop.CATS[it.cat].n.toLowerCase() : 'cloth')
      + (q.daily ? ' · featured' : '')
      + (worn ? ' · worn' : q.owned ? ' · owned' : '');
    return `<article class="scard ${previewId === it.id ? 'on' : ''}" data-id="${esc(it.id)}" style="--rar:${rar.c}">
      <div class="swatch">${swatch(it)}</div>
      <h2>${esc(it.name)}</h2>
      <p class="smeta" style="color:${rar.c}">${esc(meta)}</p>
      <p class="sblurb">${esc(it.blurb || '')}</p>
      ${priceHTML(q)}
      <button type="button" data-act="buy">${esc(action)}</button>
    </article>`;
  }).join('');
  if (!list.length) {
    grid.innerHTML = '<p class="at-empty">Nothing in this rack yet. Claim a season tier, or wait for a featured dawn.</p>';
    root.dataset.fill = '0';
  }
  grid.querySelectorAll('.scard').forEach((card) => {
    card.onclick = (e) => {
      previewId = card.dataset.id;
      paintSquad(Shop.find(previewId));
      grid.querySelectorAll('.scard').forEach((c) => c.classList.toggle('on', c === card));
      if (e.target && e.target.dataset && e.target.dataset.act === 'buy') actBuy(card.dataset.id);
    };
  });
}

function actBuy(id) {
  const today = Shop.londonDate(new Date());
  const q = Shop.quote(id, today);
  if (!q.item) return;
  if (q.owned) {
    Shop.equip(id);
    try { snd.click(); } catch (e) { /* audio optional */ }
  } else if (q.blocked) {
    try { snd.click(); } catch (e) { /* audio optional */ }
  } else if (q.short) {
    const blurb = root.querySelector('#at-blurb');
    blurb.textContent = 'Short ' + Shop.fmt(q.short) + ' Gleams. They come from clears, stars, the daily vault, score marks, and streaks. They are not for sale.';
    try { snd.click(); } catch (e) { /* audio optional */ }
    return;
  } else {
    const res = Shop.buy(id, today);
    try { if (res.ok) snd.coin(); else snd.click(); } catch (e) { /* audio optional */ }
  }
  hooks.onChange();
  paintShop();
}

function paintSeason() {
  root.dataset.view = 'season';
  root.dataset.fill = '0';
  root.querySelector('.at-title').textContent = 'Season pass';
  root.querySelector('#at-switch').textContent = 'Style shop';
  root.querySelector('#at-bal').textContent = Shop.fmt(Shop.balance());
  const p = Shop.pass();
  const reward = Shop.tierReward(Math.min(Shop.TIERS, Math.max(1, p.tier + (p.maxed ? 0 : 1))));
  paintSquad(reward && reward.item);
  paintFourfold();
  root.querySelector('#at-tabs').innerHTML = '';
  const frac = p.maxed ? 1 : Math.max(0, Math.min(1, p.into / p.need));
  const prog = p.maxed
    ? 'Tier ' + p.tier + ' / ' + p.tiers + ' · complete'
    : 'Tier ' + p.tier + ' / ' + p.tiers + ' · ' + p.into + ' / ' + p.need + ' XP';
  const days = p.days === 0 ? 'the vigil turns tonight' : p.days + ' days left';
  let banner = '';
  if (p.banner) {
    banner = `<div class="sbanner">
      <b>The vigil turns. A new season has begun.</b>
      <p>${esc(p.name)} is open. Every tier is free. Cloth you already claimed stays with the squad.</p>
      <button type="button" id="at-dismiss">I see it</button>
    </div>`;
  }
  const ready = Shop.claimable();
  const rowsHtml = [];
  for (let t = 1; t <= Shop.TIERS; t++) {
    const r = Shop.tierReward(t);
    const reached = p.tier >= t;
    const done = p.claimed.indexOf(t) >= 0;
    const can = reached && !done;
    const cls = done ? 'done' : can ? 'can' : reached ? 'now' : 'locked';
    const current = t === p.tier ? ' current' : '';
    let action = '';
    if (done) action = '<span class="kept">Kept</span>';
    else if (can) {
      const dup = r && Shop.owned(r.item.id);
      action = `<button type="button" data-tier="${t}">${dup ? ('Keep ' + r.keep + ' Gleams') : 'Claim'}</button>`;
    } else action = '<span class="need">' + (t * Shop.XP_TIER) + ' XP</span>';
    const name = r ? r.item.name : 'Tier ' + t;
    const sub = r ? (rarity(r.item).n + ' ' + (Shop.CATS[r.item.cat] ? Shop.CATS[r.item.cat].n.toLowerCase() : '')) : '';
    rowsHtml.push(`<div class="tier ${cls}${current}">
      <span class="tn">${t < 10 ? '0' : ''}${t}</span>
      <span class="swatch">${r ? swatch(r.item) : ''}</span>
      <span class="tname"><b>${esc(name)}</b><small>${esc(sub)}</small></span>
      ${action}
    </div>`);
  }
  root.querySelector('#at-note').textContent = '';
  root.querySelector('#at-grid').innerHTML = `
    <div class="shead">
      <p class="smonth">${esc(p.name)} · every tier is free</p>
      <div class="sbar"><i style="width:${Math.round(frac * 100)}%"></i></div>
      <p class="sprog">${esc(prog)} · ${esc(days)}</p>
      ${banner}
      <p class="shelp">Progress comes from clears, stars, the daily vault, and streaks. Rewards are cloth.</p>
      ${ready ? '<button type="button" id="at-claimall" class="claimall">Claim all ' + ready + '</button>' : ''}
    </div>
    <div class="tlist">${rowsHtml.join('')}</div>`;
  const dismiss = root.querySelector('#at-dismiss');
  if (dismiss) dismiss.onclick = () => { Shop.dismissBanner(); hooks.onChange(); paintSeason(); };
  const all = root.querySelector('#at-claimall');
  if (all) all.onclick = () => {
    for (let t = 1; t <= Shop.TIERS; t++) Shop.claim(t);
    try { snd.level(); } catch (e) { /* audio optional */ }
    hooks.onChange();
    paintSeason();
  };
  root.querySelectorAll('#at-grid [data-tier]').forEach((b) => {
    b.onclick = () => {
      const res = Shop.claim(+b.dataset.tier);
      try { if (res.ok) snd.loot(); } catch (e) { /* audio optional */ }
      hooks.onChange();
      paintSeason();
    };
  });
  root.querySelectorAll('.tier').forEach((row) => {
    row.onclick = (e) => {
      if (e.target && e.target.tagName === 'BUTTON') return;
      const n = row.querySelector('.tn');
      const tier = n ? parseInt(n.textContent, 10) : 0;
      const r = Shop.tierReward(tier);
      if (r) paintSquad(r.item);
    };
  });
}

function paint() {
  if (!root || root.classList.contains('hidden')) return;
  if (view === 'season') paintSeason();
  else paintShop();
}

function ensure() {
  if (root) return;
  root = document.createElement('div');
  root.id = 'atelier';
  root.className = 'atelier hidden';
  root.innerHTML = `
    <header class="at-bar">
      <div>
        <div class="eyebrow">Greenhollow Vale</div>
        <h1 class="at-title">Style shop</h1>
      </div>
      <div class="at-purse"><span>Gleams</span><b id="at-bal">0</b></div>
    </header>
    <div class="at-layout">
      <aside class="at-stage">
        <p class="at-kicker">Squad preview</p>
        <div class="squad" id="at-squad"></div>
        <p class="at-blurb" id="at-blurb"></p>
        <button type="button" class="fourfold" id="at-four"></button>
      </aside>
      <section class="at-main">
        <nav class="at-tabs" id="at-tabs"></nav>
        <p class="at-note" id="at-note"></p>
        <div class="at-grid" id="at-grid"></div>
      </section>
    </div>
    <footer class="at-foot">
      <button type="button" id="at-back">Back</button>
      <button type="button" id="at-switch">Season</button>
    </footer>`;
  document.body.appendChild(root);
  root.querySelector('#at-back').onclick = () => close();
  root.querySelector('#at-switch').onclick = () => open(view === 'shop' ? 'season' : 'shop');
  root.querySelector('#at-four').onclick = () => {
    const res = Shop.equip('fourfold');
    if (res.ok) {
      try { snd.click(); } catch (e) { /* audio optional */ }
      hooks.onChange();
      paint();
    } else {
      paint();
      const blurb = root.querySelector('#at-blurb');
      if (blurb) blurb.textContent = 'Fourfold Vigil is locked. It lights when this squad has walked all four games. Nothing is sent anywhere for it.';
    }
  };
  onKey = (e) => {
    if (e.key === 'Escape' && isOpen()) { e.preventDefault(); e.stopImmediatePropagation(); close(); }
  };
  document.addEventListener('keydown', onKey);
}

function open(next) {
  ensure();
  view = next === 'season' ? 'season' : 'shop';
  if (view === 'shop' && !previewId) {
    const first = Shop.featured(Shop.londonDate(new Date()))[0];
    if (first) previewId = first.id;
  }
  root.classList.remove('hidden');
  document.body.classList.add('atelier-open');
  paint();
  try { snd.click(); } catch (e) { /* audio optional */ }
}
function close() {
  if (!root) return;
  root.classList.add('hidden');
  document.body.classList.remove('atelier-open');
  hooks.onClose();
}
function isOpen() { return !!(root && !root.classList.contains('hidden')); }
function refresh() { if (isOpen()) paint(); }

function purseLine() {
  const p = Shop.pass();
  const ready = Shop.claimable();
  let extra = '';
  if (p.banner) extra = ' · new season';
  else if (ready) extra = ' · reward ready';
  if (Shop.fourfoldLit()) extra += ' · Fourfold Vigil lit';
  return 'Gleams ' + Shop.fmt(Shop.balance()) + ' · ' + p.name + ' · tier ' + p.tier + ' / ' + p.tiers + extra;
}

function mount(h) {
  hooks = Object.assign({ onChange() {}, onClose() {} }, h || {});
  ensure();
}

export { mount, open, close, isOpen, refresh, purseLine };
