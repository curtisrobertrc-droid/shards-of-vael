// First-run coach for the opening chamber.
// The seen flag is its own localStorage key. It is not part of the vault save,
// so it cannot change a score, the daily vault seed, or the notice board ledger.
// If storage is missing or throws, an in-memory map is used and nothing crashes.

export const COACH_SEEN_KEY = 'vael.coach.seen';

export const STEP_IDS = ['move', 'follow', 'attack', 'shard', 'door'];
export const STEP_MIN = [1.45, 2.05, 1.45, 1.45, 1.6];
export const STEP_MAX = [6.1, 6.3, 6.5, 6.6, 7.0];

const COPY = {
  move: {
    kicker: 'Quiet first chamber',
    title: 'Lead the way',
    body: 'Drag the stick to move your lead guardian. With a mouse or keys, use WASD or the arrows, or click the ground.',
  },
  follow: {
    kicker: 'Quiet first chamber',
    title: 'The squad follows',
    body: 'The others follow the leader and fight on their own. You only have to lead.',
  },
  attack: {
    kicker: 'Quiet first chamber',
    title: 'Attack and a skill',
    body: 'Tap or click a foe to mark them, or use the target button. Then press 1 or 2, or a skill button.',
  },
  shard: {
    kicker: 'Quiet first chamber',
    title: 'Pick up the shards',
    body: 'Walk over a glowing shard. Ash, bright and lantern are the purse you bring home.',
  },
  door: {
    kicker: 'Quiet first chamber',
    title: 'The exit door',
    body: 'The gate at the far end is the way on. Walk through it when the chamber is clear.',
  },
};

const memory = new Map();

function memoryStore() {
  return {
    getItem(k) { return memory.has(k) ? memory.get(k) : null; },
    setItem(k, v) { memory.set(k, String(v)); },
  };
}

export function openCoachStore(storage) {
  if (storage) return storage;
  try {
    if (typeof localStorage === 'undefined' || !localStorage) return memoryStore();
    const probe = '__vael_coach_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch (e) {
    return memoryStore();
  }
}

export function readSeen(storage) {
  try {
    return openCoachStore(storage).getItem(COACH_SEEN_KEY) === '1';
  } catch (e) {
    return false;
  }
}

export function writeSeen(storage) {
  try {
    openCoachStore(storage).setItem(COACH_SEEN_KEY, '1');
    return true;
  } catch (e) {
    try { memoryStore().setItem(COACH_SEEN_KEY, '1'); } catch (e2) { /* ignore */ }
    return false;
  }
}

// The first chamber of any run, including a challenge link, shows the coach once.
// Replay shows it again. Later chambers never do.
export function shouldShowCoach(opts) {
  const o = opts || {};
  if ((o.chamber | 0) !== 0) return false;
  if (o.replay) return true;
  return !o.seen;
}

export function signalsOf(base, now) {
  const b = base || {};
  const n = now || {};
  const lx = n.leader ? Number(n.leader.x) || 0 : (b.lx || 0);
  const lz = n.leader ? Number(n.leader.z) || 0 : (b.lz || 0);
  const moved = Math.hypot(lx - (b.lx || 0), lz - (b.lz || 0)) > 1.15;
  let followed = false;
  const allies = Array.isArray(n.allies) ? n.allies : [];
  const origin = Array.isArray(b.allies) ? b.allies : [];
  for (let i = 0; i < allies.length; i++) {
    const a = allies[i];
    const p = origin[i];
    if (!a) continue;
    if (p && Math.hypot((a.x || 0) - (p.x || 0), (a.z || 0) - (p.z || 0)) > 0.65) followed = true;
    if (n.leader && moved && Math.hypot((a.x || 0) - lx, (a.z || 0) - lz) < 6.2) followed = true;
  }
  const attacked = (n.cast | 0) > (b.cast | 0) || (n.swing | 0) > (b.swing | 0) || (n.mark | 0) > (b.mark | 0);
  const picked = (n.shards | 0) > (b.shards | 0);
  const towardDoor = lx > (b.lx || 0) + 1.8;
  return { moved, followed, attacked, picked, towardDoor };
}

export function baselineOf(ctx) {
  const c = ctx || {};
  const leader = c.leader || { x: 0, z: 0 };
  return {
    lx: Number(leader.x) || 0,
    lz: Number(leader.z) || 0,
    allies: (c.allies || []).map((a) => ({ x: Number(a.x) || 0, z: Number(a.z) || 0 })),
    cast: c.cast | 0,
    swing: c.swing | 0,
    mark: c.mark | 0,
    shards: c.shards | 0,
  };
}

export function tickStep(state, dt, signals) {
  const step = (state && state.step) | 0;
  let elapsed = ((state && state.elapsed) || 0) + (Number(dt) || 0);
  if (elapsed < 0) elapsed = 0;
  if (step < 0 || step >= STEP_IDS.length) return { step: STEP_IDS.length, elapsed: 0, done: true };
  const sig = signals || {};
  const id = STEP_IDS[step];
  const ready = elapsed >= STEP_MIN[step];
  const timed = elapsed >= STEP_MAX[step];
  let hit = false;
  if (ready) {
    if (id === 'move') hit = !!sig.moved;
    else if (id === 'follow') hit = !!sig.followed;
    else if (id === 'attack') hit = !!sig.attacked;
    else if (id === 'shard') hit = !!sig.picked;
    else if (id === 'door') hit = !!sig.towardDoor;
  }
  if (hit || timed) {
    const next = step + 1;
    if (next >= STEP_IDS.length) return { step: next, elapsed: 0, done: true };
    return { step: next, elapsed: 0, done: false };
  }
  return { step, elapsed, done: false };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

function drawKey(ctx, x, y, label, hot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = hot ? '#4a3018' : '#140e0c';
  ctx.strokeStyle = hot ? '#f0d090' : '#6a5032';
  ctx.lineWidth = hot ? 2.5 : 1.5;
  roundRect(ctx, -16, -16, 32, 32, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hot ? '#f0d090' : '#f3ead7';
  ctx.font = '600 14px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawMouse(ctx, x, y, time, reduce) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#140e0c';
  ctx.strokeStyle = '#e2c27a';
  ctx.lineWidth = 2;
  roundRect(ctx, -13, -18, 26, 38, 12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(0, -2);
  ctx.stroke();
  const hot = reduce || Math.sin(time * 4) > 0;
  ctx.fillStyle = hot ? '#e2c27a' : '#3a2e22';
  roundRect(ctx, -11, -16, 11, 14, 8);
  ctx.fill();
  ctx.restore();
  if (!reduce) {
    const u = (time * 0.7) % 1;
    ctx.beginPath();
    ctx.arc(x, y + 4, 8 + u * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(226, 194, 122, ${0.7 * (1 - u)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawStick(ctx, x, y, time, reduce) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(243, 234, 215, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();
  const ang = reduce ? -0.6 : time * 1.4;
  const kx = Math.cos(ang) * 12;
  const ky = Math.sin(ang) * 10;
  ctx.fillStyle = 'rgba(226, 194, 122, 0.85)';
  ctx.beginPath();
  ctx.arc(kx, ky, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFinger(ctx, x, y, angle, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(226, 194, 122, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, 10);
  ctx.quadraticCurveTo(-6, 4, 0, 0);
  ctx.stroke();
  ctx.fillStyle = '#f6efe2';
  ctx.strokeStyle = '#1a1008';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(2, -2, 10, 13, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-1, -6, 3.5, 2.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, time) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  if (len < 28) return;
  const ux = dx / len;
  const uy = dy / len;
  const bob = Math.sin(time * 4) * 4;
  const startX = x1 + ux * 6;
  const startY = y1 + uy * 6 + bob;
  const endX = x2 - ux * 18;
  const endY = y2 - uy * 18;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(12, 8, 6, 0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  const grad = ctx.createLinearGradient(startX, startY, endX, endY);
  grad.addColorStop(0, '#f3ead7');
  grad.addColorStop(1, '#e2c27a');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  const ang = Math.atan2(endY - startY, endX - startX);
  ctx.translate(endX, endY);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fillStyle = '#f0d090';
  ctx.strokeStyle = '#1a1008';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawRing(ctx, x, y, time, reduce) {
  const u = reduce ? 0.4 : (time * 0.85) % 1;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 12 + u * 22, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(226, 194, 122, ${0.85 * (1 - u)})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(226, 194, 122, 0.22)';
  ctx.fill();
  ctx.restore();
}

function drawArch(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#1a1008';
  ctx.lineWidth = 6;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(-16, 14);
  ctx.lineTo(-16, -6);
  ctx.quadraticCurveTo(-16, -18, 0, -18);
  ctx.quadraticCurveTo(16, -18, 16, -6);
  ctx.lineTo(16, 14);
  ctx.stroke();
  ctx.strokeStyle = '#f0d090';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawShard(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3) * 4);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#e2c27a';
  ctx.strokeStyle = '#1a1008';
  ctx.lineWidth = 2;
  ctx.fillRect(-11, -11, 22, 22);
  ctx.strokeRect(-11, -11, 22, 22);
  ctx.restore();
}

function localOf(fx, pt) {
  const r = fx.getBoundingClientRect();
  return { x: pt.x - r.left, y: pt.y - r.top };
}

export function createCoach(opts) {
  const options = opts || {};
  const root = typeof document !== 'undefined' ? document.getElementById('coach') : null;
  if (!root) {
    return {
      begin() {},
      dismiss() {},
      hold() {},
      tick() {},
      get running() { return false; },
      get step() { return ''; },
      get locked() { return false; },
    };
  }
  const fx = document.getElementById('coachFx');
  const title = document.getElementById('coachTitle');
  const body = document.getElementById('coachBody');
  const kicker = document.getElementById('coachKicker');
  const pips = document.getElementById('coachPips');
  const ctx2d = fx && fx.getContext ? fx.getContext('2d') : null;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let running = false;
  let locked = false;
  let step = 0;
  let elapsed = 0;
  let baseline = null;
  let lastCtx = null;
  let raf = 0;

  function calm(on) {
    try { if (options.onCalm) options.onCalm(!!on); } catch (e) { /* ignore */ }
  }

  function paintPips() {
    if (!pips) return;
    pips.replaceChildren();
    for (let i = 0; i < STEP_IDS.length; i++) {
      const dot = document.createElement('i');
      if (i <= step) dot.className = 'on';
      pips.appendChild(dot);
    }
  }

  function setStep(index) {
    step = index;
    elapsed = 0;
    baseline = null;
    const id = STEP_IDS[index] || '';
    root.dataset.step = id;
    if (document.body) document.body.dataset.coachStep = id;
    const copy = COPY[id] || COPY.move;
    if (kicker) kicker.textContent = copy.kicker + '  ·  ' + (index + 1) + ' / ' + STEP_IDS.length;
    if (title) title.textContent = copy.title;
    if (body) body.textContent = copy.body;
    paintPips();
  }

  function resize() {
    if (!fx) return;
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    const w = fx.clientWidth || window.innerWidth;
    const h = fx.clientHeight || window.innerHeight;
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (fx.width !== pw || fx.height !== ph) {
      fx.width = pw;
      fx.height = ph;
    }
    fx._dpr = dpr;
  }

  function projectOf(p) {
    if (!p || !options.project) return null;
    try {
      const s = options.project(p.x, p.y == null ? 1.2 : p.y, p.z);
      if (!s) return null;
      return localOf(fx, s);
    } catch (e) {
      return null;
    }
  }

  function cardAnchor() {
    const card = document.getElementById('coachCard');
    const r = fx.getBoundingClientRect();
    if (!card) return { x: r.width * 0.5, y: 200 };
    const c = card.getBoundingClientRect();
    return { x: c.left - r.left + c.width * 0.5, y: c.bottom - r.top + 8 };
  }

  function paintKeys(x, y, time, compact) {
    const keys = ['W', 'A', 'S', 'D'];
    const hot = reduce ? 0 : Math.floor(time * 1.3) % 4;
    const s = compact ? 0.78 : 1;
    ctx2d.save();
    ctx2d.translate(x, y);
    ctx2d.scale(s, s);
    drawKey(ctx2d, 0, -34, keys[0], hot === 0);
    drawKey(ctx2d, -34, 0, keys[1], hot === 1);
    drawKey(ctx2d, 0, 0, keys[2], hot === 2);
    drawKey(ctx2d, 34, 0, keys[3], hot === 3);
    ctx2d.restore();
    drawMouse(ctx2d, x + 78 * s, y - 8 * s, time, reduce);
  }

  function paintMove(w, h, time) {
    const joy = document.getElementById('joy');
    const joyOn = joy && getComputedStyle(joy).display !== 'none' && joy.offsetWidth > 0;
    const card = document.getElementById('coachCard');
    const fr = fx.getBoundingClientRect();
    let cardTop = h * 0.2;
    if (card) cardTop = card.getBoundingClientRect().top - fr.top;
    const lowCard = cardTop > h * 0.45;
    if (joyOn) {
      const jr = joy.getBoundingClientRect();
      const jx = jr.left - fr.left + jr.width * 0.5;
      const jy = jr.top - fr.top + jr.height * 0.5;
      drawStick(ctx2d, jx, jy, time, reduce);
      const phase = reduce ? 0.4 : (time / 1.6) % 1;
      const ang = phase * Math.PI * 2;
      drawFinger(ctx2d, jx + Math.cos(ang) * 16, jy + Math.sin(ang) * 12, ang + 0.8, 0.95);
    }
    if (lowCard) {
      paintKeys(Math.min(w * 0.56, w - 130), 176, time, true);
      return;
    }
    const baseY = Math.min(h - 150, h * 0.72);
    const originX = w * 0.5 - 20;
    if (!joyOn) drawStick(ctx2d, originX - 108, baseY - 4, time, reduce);
    paintKeys(originX, baseY, time, false);
  }

  function onScreen(p, w, h) {
    return !!p && p.x > 28 && p.y > 28 && p.x < w - 28 && p.y < h - 28;
  }

  function paintWorld(w, h, time, id) {
    const from = cardAnchor();
    if (id === 'follow' && lastCtx && lastCtx.leader) {
      const lead = projectOf({ x: lastCtx.leader.x, y: 1.5, z: lastCtx.leader.z });
      const allies = lastCtx.allies || [];
      if (lead) drawRing(ctx2d, lead.x, lead.y, time, reduce);
      if (allies.length && lead) {
        let ax = 0;
        let az = 0;
        for (const a of allies) { ax += a.x; az += a.z; }
        ax /= allies.length;
        az /= allies.length;
        const p = projectOf({ x: ax, y: 1.35, z: az });
        if (onScreen(p, w, h)) drawArrow(ctx2d, lead.x, lead.y, p.x, p.y, time);
      }
      return;
    }
    if (id === 'attack') {
      const foes = (lastCtx && lastCtx.foes) || [];
      let target = null;
      let best = 1e9;
      const lead = lastCtx && lastCtx.leader;
      for (const f of foes) {
        const p = projectOf(f);
        if (!onScreen(p, w, h)) continue;
        drawRing(ctx2d, p.x, p.y, time, reduce);
        const d = lead ? Math.hypot(f.x - lead.x, f.z - lead.z) : 0;
        if (d < best) { best = d; target = p; }
      }
      const bar = document.getElementById('hotbar');
      if (bar && target) {
        const br = bar.getBoundingClientRect();
        const fr = fx.getBoundingClientRect();
        const bx = br.left - fr.left + Math.min(br.width * 0.42, 86);
        const by = br.top - fr.top + 6;
        drawArrow(ctx2d, bx, by, target.x, target.y, time);
      }
      return;
    }
    if (id === 'shard') {
      const drops = (lastCtx && lastCtx.drops) || [];
      let target = null;
      for (const d of drops) {
        const p = projectOf(d);
        if (!onScreen(p, w, h)) continue;
        drawShard(ctx2d, p.x, p.y, time);
        drawRing(ctx2d, p.x, p.y, time, reduce);
        target = p;
      }
      if (!target && lastCtx && lastCtx.leader) {
        const spot = { x: lastCtx.leader.x + 2.5, y: 0.85, z: lastCtx.leader.z + 0.5 };
        target = projectOf(spot);
        if (onScreen(target, w, h)) {
          drawShard(ctx2d, target.x, target.y, time);
          drawRing(ctx2d, target.x, target.y, time, reduce);
        } else target = null;
      }
      if (target) drawArrow(ctx2d, from.x, from.y, target.x, target.y, time);
      return;
    }
    if (id === 'door' && lastCtx && lastCtx.door && lastCtx.leader) {
      const door = lastCtx.door;
      const lead = lastCtx.leader;
      const full = projectOf(door);
      let p = onScreen(full, w, h) ? full : null;
      if (!p) {
        const sx = Math.sign(door.x - lead.x) || 1;
        const sz = Math.sign(door.z - lead.z) || 0;
        p = projectOf({ x: lead.x + sx * 3.2, y: 0.4, z: lead.z + sz * 1.2 });
      }
      if (!onScreen(p, w, h)) return;
      drawArch(ctx2d, p.x, p.y, time);
      drawRing(ctx2d, p.x, p.y, time, reduce);
      drawArrow(ctx2d, from.x, from.y, p.x, p.y, time);
    }
  }

  function paint(now) {
    if (!running || !ctx2d || !fx) return;
    resize();
    const dpr = fx._dpr || 1;
    const w = fx.width / dpr;
    const h = fx.height / dpr;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.clearRect(0, 0, w, h);
    const time = (now || 0) / 1000;
    const id = STEP_IDS[step] || 'move';
    if (id === 'move') paintMove(w, h, time);
    else paintWorld(w, h, time, id);
  }

  function frame(now) {
    if (!running) return;
    paint(now);
    raf = requestAnimationFrame(frame);
  }

  function begin() {
    writeSeen(options.storage);
    running = true;
    locked = false;
    baseline = null;
    root.hidden = false;
    setStep(0);
    calm(true);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }

  function dismiss() {
    if (!running && root.hidden) {
      calm(false);
      return;
    }
    running = false;
    locked = false;
    baseline = null;
    lastCtx = null;
    cancelAnimationFrame(raf);
    root.hidden = true;
    root.dataset.step = '';
    if (document.body) document.body.dataset.coachStep = '';
    calm(false);
  }

  function hold(index) {
    const i = Math.max(0, Math.min(STEP_IDS.length - 1, index | 0));
    if (!running) {
      writeSeen(options.storage);
      running = true;
      root.hidden = false;
      calm(true);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
    locked = true;
    setStep(i);
  }

  function tick(ctx, dt) {
    if (!running) return;
    lastCtx = ctx || lastCtx;
    if (!baseline) baseline = baselineOf(ctx);
    if (locked || (ctx && ctx.paused)) return;
    const signals = signalsOf(baseline, ctx);
    const next = tickStep({ step, elapsed }, dt, signals);
    if (next.done) {
      dismiss();
      return;
    }
    if (next.step !== step) {
      setStep(next.step);
      try { if (options.onAdvance) options.onAdvance(); } catch (e) { /* ignore */ }
      return;
    }
    elapsed = next.elapsed;
  }

  const skip = document.getElementById('coachSkip');
  if (skip) {
    skip.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
    skip.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
      try { if (options.onSkip) options.onSkip(); } catch (err) { /* ignore */ }
    });
  }

  return {
    begin,
    dismiss,
    hold,
    tick,
    get running() { return running; },
    get step() { return running ? (STEP_IDS[step] || '') : ''; },
    get locked() { return locked; },
  };
}
