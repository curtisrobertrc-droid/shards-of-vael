import * as THREE from 'three';
import { HEROES, FOES, BOSSES, SKILLS, heroStats } from './data.js';

const UP = new THREE.Vector3(0, 1, 0);
const SLOTS = [[-1.45, -1.9], [1.45, -1.9], [0.05, -3.2]];

let glowTex = null;
function glow() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.7)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

export function createCombat(scene, G, SkeletonUtils) {
  const sim = {
    mode: 'hub',
    heroes: [],
    foes: [],
    shots: [],
    zones: [],
    tells: [],
    drops: [],
    fx: [],
    events: [],
    rects: [],
    blocks: [],
    move: { x: 0, z: 0 },
    focus: null,
    hold: false,
    cleared: true,
    hitstop: 0,
    shake: 0,
    depth: 0,
    mul: 1,
    run: null,
    draught: { n: 3, cd: 0 },
    queued: null,
    t: 0,
    leaderId: 'warden',
  };

  const baseScale = {};
  const sphere = new THREE.SphereGeometry(0.18, 8, 6);
  const PMAX = 420;
  const parts = makeParts();

  function ev(type, extra) { sim.events.push(Object.assign({ type }, extra)); }

  function makeChar(path, height, tint) {
    const src = G[path];
    const obj = SkeletonUtils.clone(src.scene);
    if (baseScale[path] === undefined) {
      const t = src.scene.clone(true);
      t.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(t);
      baseScale[path] = 1 / Math.max(0.01, b.max.y - b.min.y);
    }
    const holder = new THREE.Group();
    holder.add(obj);
    obj.scale.setScalar(baseScale[path] * height);
    const mats = [];
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      if (tint) o.material.color.multiply(new THREE.Color(tint));
      o.castShadow = true;
      o.frustumCulled = false;
      o.userData.em = o.material.emissive ? o.material.emissive.clone() : new THREE.Color(0);
      o.userData.emI = o.material.emissiveIntensity || 0;
      mats.push(o.material);
    });
    const mixer = new THREE.AnimationMixer(obj);
    const actions = {};
    for (const clip of src.animations) actions[clip.name] = mixer.clipAction(clip);
    scene.add(holder);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    holder.add(blob);
    return { holder, obj, mixer, actions, mats, cur: null, lock: 0, flash: 0 };
  }

  function play(c, name, once = false, speed = 1) {
    const a = c.actions[name];
    if (!a || (c.cur === name && !once)) return;
    const prev = c.cur ? c.actions[c.cur] : null;
    a.reset().setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.enabled = true;
    a.setEffectiveTimeScale(speed);
    a.setEffectiveWeight(1);
    a.play();
    if (prev && prev !== a) { prev.fadeOut(0.12); a.fadeIn(0.12); }
    c.cur = name;
    if (once) c.lock = a.getClip().duration / speed * 0.85;
  }

  function flash(c, color, t = 0.1) {
    for (const m of c.mats) { m.emissive.set(color); m.emissiveIntensity = 0.85; }
    c.flash = t;
  }

  function attachGear(c, mode) {
    if (!mode || mode === 'none' || mode === false) return;
    let arm = null;
    let armL = null;
    c.obj.traverse((o) => {
      if (o.name === 'arm-right') arm = o;
      if (o.name === 'arm-left') armL = o;
    });
    if (arm && G['chars/weapon-sword'] && mode !== 'shield') {
      const sw = G['chars/weapon-sword'].scene.clone(true);
      sw.position.set(0, -0.2, 0.06);
      sw.rotation.set(0.9, 0, 0);
      sw.scale.setScalar(1.45);
      arm.add(sw);
    }
    if (armL && G['chars/shield-round'] && (mode === 'both' || mode === true)) {
      const sh = G['chars/shield-round'].scene.clone(true);
      sh.position.set(0.07, -0.1, 0.02);
      sh.rotation.set(0, Math.PI / 2, 0);
      sh.scale.setScalar(0.8);
      armL.add(sh);
    }
  }
  function addCape(holder, color, wide) {
    const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.8, side: THREE.DoubleSide, emissive: new THREE.Color(color), emissiveIntensity: 0.18 });
    cloth.userData.baseColor = color;
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(wide, 0.78), cloth);
    cape.position.set(0, 0.82, -0.22);
    cape.userData.kind = 'cape';
    holder.add(cape);
    const band = new THREE.Mesh(new THREE.BoxGeometry(wide * 0.95, 0.1, 0.14), cloth);
    band.position.set(0, 1.18, 0.02);
    band.userData.kind = 'cape';
    holder.add(band);
  }

  const crestCache = {};
  function crestTex(style) {
    const key = style || 'mill';
    if (crestCache[key]) return crestCache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 64, 64);
    g.strokeStyle = '#e2c27a';
    g.fillStyle = '#e2c27a';
    g.lineWidth = 4;
    if (key === 'four') {
      [[20, 20], [44, 20], [20, 44], [44, 44]].forEach(([x, y]) => {
        g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-7, -7, 14, 14); g.restore();
      });
    } else if (key === 'thorn' || key === 'saint') {
      g.beginPath();
      [0, 1, 2, 3, 4].forEach((i) => {
        const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        const r = i % 2 ? 12 : 26;
        const x = 32 + Math.cos(a) * r;
        const y = 34 + Math.sin(a) * r;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      });
      g.closePath(); g.fill();
    } else if (key === 'lantern') {
      g.strokeRect(22, 16, 20, 28); g.beginPath(); g.moveTo(32, 16); g.lineTo(32, 44); g.stroke();
    } else if (key === 'dawn' || key === 'crown') {
      g.beginPath(); g.moveTo(12, 44); g.lineTo(20, 22); g.lineTo(32, 36); g.lineTo(44, 16); g.lineTo(52, 36); g.lineTo(32, 28); g.closePath(); g.stroke();
    } else {
      g.beginPath(); g.arc(32, 32, 16, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 14); g.moveTo(32, 32); g.lineTo(46, 40); g.moveTo(32, 32); g.lineTo(18, 40); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    crestCache[key] = tex;
    return tex;
  }

  function styleNow() {
    try { return typeof sim.styleOf === 'function' ? sim.styleOf() : null; } catch (e) { return null; }
  }

  function applyStyle(h) {
    if (!h || !h.char) return;
    const look = styleNow();
    h._style = look;
    h.char.obj.traverse((o) => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      if (!o.userData.baseColor) o.userData.baseColor = o.material.color.clone();
      if (look && look.tint != null) o.material.color.copy(o.userData.baseColor).lerp(new THREE.Color(look.tint), 0.58);
      else o.material.color.copy(o.userData.baseColor);
    });
    h.char.holder.traverse((o) => {
      if (!o.isMesh || o.userData.kind !== 'cape' || !o.material) return;
      const base = o.material.userData.baseColor;
      const next = look && look.cape != null ? look.cape : base;
      if (next == null) return;
      o.material.color.setHex(next);
      if (o.material.emissive) o.material.emissive.setHex(next);
    });
    const old = h.char.holder.getObjectByName('style-crest');
    if (old) { h.char.holder.remove(old); if (old.material) old.material.dispose(); }
    if (look && look.crestStyle) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: crestTex(look.crestStyle), transparent: true, depthWrite: false }));
      sp.name = 'style-crest';
      sp.position.set(0, 1.72, 0.08);
      sp.scale.set(0.46, 0.46, 1);
      h.char.holder.add(sp);
    }
  }

  function addEyes(holder, color, y, s) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    sp.position.set(0, y, 0.22);
    sp.scale.set(s * 1.7, s * 0.55, 1);
    holder.add(sp);
  }

  function leader() { return sim.heroes.find((h) => h.leader) || sim.heroes[0]; }
  function living(list) { return list.filter((a) => a && !a.down); }

  function nextLiving(from) {
    const list = sim.heroes;
    if (!list.length) return null;
    const start = from ? list.indexOf(from) : -1;
    for (let i = 1; i <= list.length; i++) {
      const h = list[(start + i + list.length) % list.length];
      if (h && !h.down) return h;
    }
    return null;
  }

  function setLeader(id, opt = {}) {
    const next = sim.heroes.find((h) => h.id === id && !h.down);
    if (!next || next.leader) return next || null;
    for (const h of sim.heroes) {
      h.leader = false;
      h.dest = null;
    }
    next.leader = true;
    next.dest = null;
    sim.queued = null;
    sim.leaderId = next.id;
    if (opt.toast) ev('toast', { text: next.name + ' takes the lead', sub: opt.sub || '' });
    ev('lead', { id: next.id, name: next.name });
    return next;
  }

  function cycleLeader() {
    const cur = leader();
    const next = nextLiving(cur);
    if (!next || next === cur) return cur || null;
    return setLeader(next.id);
  }
  function dist(a, b) { return Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); }

  function nearest(from, list, max = 99) {
    let best = null;
    let bd = max;
    for (const o of list) {
      if (!o || o.down) continue;
      const d = dist(from, o);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  function face(a, x, z) { a.facing = Math.atan2(x - a.pos.x, z - a.pos.z); }

  function move(a, x, z, speed, dt) {
    a.pos.x += x * speed * dt;
    a.pos.z += z * speed * dt;
    a.facing = Math.atan2(x, z);
    if (a.char.lock <= 0) play(a.char, speed > a.speed * 0.75 ? 'sprint' : 'walk', false, 1.05);
    a.moving = true;
  }

  function inside(x, z) {
    for (const r of sim.rects) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true;
    return false;
  }

  function clampPos(a) {
    if (!sim.rects.length || inside(a.pos.x, a.pos.z)) return;
    let best = null;
    let bd = 1e9;
    for (const r of sim.rects) {
      const x = Math.max(r.x0, Math.min(r.x1, a.pos.x));
      const z = Math.max(r.z0, Math.min(r.z1, a.pos.z));
      const d = (x - a.pos.x) ** 2 + (z - a.pos.z) ** 2;
      if (d < bd) { bd = d; best = { x, z }; }
    }
    if (best) { a.pos.x = best.x; a.pos.z = best.z; }
    for (const b of sim.blocks) {
      const dx = a.pos.x - b.x;
      const dz = a.pos.z - b.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      const m = b.r + a.radius;
      if (d < m) { a.pos.x = b.x + dx / d * m; a.pos.z = b.z + dz / d * m; }
    }
  }

  function separate() {
    const all = sim.heroes.concat(sim.foes);
    for (let i = 0; i < all.length; i++) {
      const a = all[i];
      if (a.down) continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j];
        if (b.down) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz) || 0.0001;
        const m = (a.radius + b.radius);
        if (d < m) {
          const p = (m - d) / d * 0.5;
          if (!a.leader) { a.pos.x -= dx * p; a.pos.z -= dz * p; }
          if (!b.leader) { b.pos.x += dx * p; b.pos.z += dz * p; }
        }
      }
    }
  }

  function burst(p, color, n, opt = {}) {
    const L = opt.soft ? parts.soft : parts.hot;
    const col = new THREE.Color(color);
    const count = parts.budget(n);
    for (let k = 0; k < count; k++) {
      const i = L.free.pop();
      if (i === undefined) return;
      const ang = Math.random() * Math.PI * 2;
      const sp = (opt.speed || 3) * (0.4 + Math.random());
      L.live.push({
        i, x: p.x, y: p.y, z: p.z,
        vx: Math.cos(ang) * sp, vy: (opt.up ?? 2.2) * (0.4 + Math.random()), vz: Math.sin(ang) * sp,
        g: opt.grav ?? 8, t: 0, life: (opt.life || 0.45) * (0.7 + Math.random() * 0.5),
        r: col.r, gg: col.g, b: col.b,
      });
    }
  }

  function ring(x, z, radius, color, life = 0.4) {
    const geo = new THREE.RingGeometry(0.15, 0.4, 28);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, 0.08, z);
    scene.add(m);
    sim.fx.push({
      m, t: 0, life,
      update(f) { const s = 0.3 + f * (radius / 0.4); m.scale.set(s, 1, s); m.material.opacity = 0.85 * (1 - f); },
    });
  }

  function dome(x, z, color) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(3.2, 18, 12), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    m.position.set(x, 1.2, z);
    scene.add(m);
    sim.fx.push({
      m, t: 0, life: 0.7,
      update(f) { m.scale.setScalar(0.4 + f * 0.9); m.material.opacity = 0.22 * (1 - f); },
    });
  }

  function pillar(x, z, color, life = 0.8) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 4.5, 10, 1, true), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    }));
    m.position.set(x, 2.2, z);
    scene.add(m);
    sim.fx.push({ m, t: 0, life, update(f) { m.material.opacity = 0.5 * (1 - f); m.scale.set(1 + f, 1, 1 + f); } });
  }

  function tell(x, z, radius, windup, dmg, hits, src) {
    const col = hits === 'foes' ? 0xd090ff : 0xff3a18;
    const geo = new THREE.CircleGeometry(radius, 28);
    geo.rotateX(-Math.PI / 2);
    const base = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.38, depthWrite: false }));
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.72, depthWrite: false }));
    const edge = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.2, radius - 0.18), radius + 0.05, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
    edge.rotation.x = -Math.PI / 2;
    base.position.set(x, 0.05, z);
    fill.position.set(x, 0.07, z);
    edge.position.set(x, 0.09, z);
    fill.scale.set(0.04, 1, 0.04);
    scene.add(base); scene.add(fill); scene.add(edge);
    sim.tells.push({ x, z, radius, windup, t: 0, dmg, hits, src, base, fill, edge });
  }

  function launch(src, x, z, tx, tz, speed, dmg, hits, color, arc = 0) {
    const dx = tx - x;
    const dz = tz - z;
    const d = Math.hypot(dx, dz) || 1;
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(sphere, mat);
    mesh.position.set(x, 1.1, z);
    scene.add(mesh);
    const light = new THREE.PointLight(color, 6, 4, 2);
    light.position.copy(mesh.position);
    scene.add(light);
    sim.shots.push({
      pos: mesh.position, vx: dx / d * speed, vz: dz / d * speed, dmg, hits, src, mesh, light,
      r: 0.4, life: d / speed + 0.35, t: 0, arc, y0: 1.1,
    });
  }

  function pool(x, z, r, life, dmg, color) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 22), new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.45, depthWrite: false,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.07, z);
    scene.add(m);
    const light = new THREE.PointLight(color, 10, r * 3, 2);
    light.position.set(x, 1.2, z);
    scene.add(light);
    sim.zones.push({ x, z, r, life, t: 0, tick: 0, dmg, hits: 'foes', mesh: m, light });
  }

  function ftext(text, a, kind) {
    sim.floatN = (sim.floatN || 0) + 1;
    const ang = sim.floatN * 2.2;
    const spread = 0.55 + (sim.floatN % 3) * 0.22;
    ev('float', {
      text,
      x: a.pos.x + Math.cos(ang) * spread,
      y: 1.7 * (a.scale || 1) + (sim.floatN % 4) * 0.18,
      z: a.pos.z + Math.sin(ang) * spread,
      kind,
    });
  }

  function strike(target, raw, src, opt = {}) {
    if (!target || target.down) return 0;
    let d = raw * (0.92 + Math.random() * 0.16);
    if (src && src.buffT > 0) d *= 1.25;
    let crit = false;
    if (src && Math.random() * 100 < (src.crit || 0)) { d *= 1.75; crit = true; }
    if (target.markT > 0) d *= 1.28;
    if (target.wardT > 0) d *= 0.55;
    const arm = target.armor || 0;
    d *= target.ally ? (70 / (70 + arm)) : (86 / (86 + arm));
    d = Math.max(1, Math.round(d));
    target.hp -= d;
    flash(target.char, crit ? 0xfff0c0 : 0xffffff, crit ? 0.2 : 0.12);
    target.squash = crit ? 0.16 : 0.1;
    if (target.char.lock <= 0.05 && !target.boss) play(target.char, 'crouch', true, 2.4);
    ftext(crit ? d + '!' : String(d), target, crit ? 'crit' : (target.ally ? 'hurt' : 'dmg'));
    burst(new THREE.Vector3(target.pos.x, 1.15, target.pos.z), crit ? 0xffe0a0 : 0xfff6e0, crit ? 16 : 8, { speed: 4.2, life: 0.4, up: 2.4 });
    if (src && src.pos && !target.boss) {
      const dx = target.pos.x - src.pos.x;
      const dz = target.pos.z - src.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      const kb = (opt.heavy || crit ? 1.05 : 0.42);
      target.pos.x += (dx / len) * kb;
      target.pos.z += (dz / len) * kb;
    } else if (src && src.pos && target.boss) {
      const dx = target.pos.x - src.pos.x;
      const dz = target.pos.z - src.pos.z;
      const len = Math.hypot(dx, dz) || 1;
      target.pos.x += (dx / len) * 0.18;
      target.pos.z += (dz / len) * 0.18;
    }
    if (!sim.lowFx && (crit || opt.heavy)) {
      const flashL = new THREE.PointLight(crit ? 0xffe0a0 : 0xfff4dd, 16, 5, 2);
      flashL.position.set(target.pos.x, 1.2, target.pos.z);
      scene.add(flashL);
      sim.fx.push({ m: flashL, t: 0, life: 0.12, update(f) { flashL.intensity = 16 * (1 - f); } });
    }
    if (opt.stun) target.stun = Math.max(target.stun, opt.stun);
    ev('snd', { n: crit ? 'crit' : 'hit' });
    if (crit || opt.heavy) {
      sim.hitstop = Math.max(sim.hitstop, opt.heavy ? 0.07 : 0.045);
      sim.zoomPunch = 1;
    }
    sim.shake = Math.max(sim.shake, crit ? 0.22 : 0.08);
    if (target.hp <= 0) kill(target);
    return d;
  }

  function heal(a, amount) {
    if (!a || a.down) return;
    const n = Math.max(1, Math.round(amount));
    a.hp = Math.min(a.maxHp, a.hp + n);
    ftext('+' + n, a, 'heal');
    burst(new THREE.Vector3(a.pos.x, 1.2, a.pos.z), 0x9dffb0, 8, { speed: 2, up: 2.5, life: 0.5 });
    ev('snd', { n: 'heal' });
  }

  function kill(a) {
    if (a.down) return;
    a.down = true;
    a.hp = 0;
    a.deathT = 0;
    play(a.char, 'die', true, 1);
    burst(new THREE.Vector3(a.pos.x, 1, a.pos.z), a.ally ? 0xff6050 : 0xffe8c0, a.boss ? 36 : 20, { speed: 3.4, up: 3.2, life: 0.9 });
    if (!a.ally) burst(new THREE.Vector3(a.pos.x, 0.8, a.pos.z), a.def?.eyes || 0xc8b8a0, 14, { speed: 2, up: 1.4, life: 0.7, soft: true });
    if (sim.focus === a) sim.focus = null;
    if (a.ally) {
      ev('snd', { n: 'hurt' });
      const rest = living(sim.heroes);
      if (!rest.length) ev('fail');
      else if (a.leader) {
        const next = nextLiving(a);
        if (next) setLeader(next.id, { toast: true, sub: a.name + ' has fallen.' });
        else ev('fail');
      }
      return;
    }
    a.deathT = 0;
    if (sim.run) sim.run.kills = (sim.run.kills || 0) + 1;
    ev('snd', { n: 'kill' });
    if (!a.summoned) dropFor(a);
    if (a.boss) {
      if (sim.run) sim.run.bosses = (sim.run.bosses || 0) + 1;
      ev('bossdown', { name: a.name });
      sim.hitstop = Math.max(sim.hitstop, 0.12);
      sim.shake = Math.max(sim.shake, 0.4);
      sim.zoomPunch = 1;
    }
    if (!living(sim.foes).length && !sim.cleared) {
      sim.cleared = true;
      ev('clear');
    }
  }

  function dropFor(a) {
    const roll = Math.random();
    const depth = sim.depth || 0;
    let key = 'ash';
    if (a.boss) key = roll < 0.55 ? 'lantern' : 'bright';
    else if (roll < 0.035 + depth * 0.01) key = 'lantern';
    else if (roll < 0.18 + depth * 0.025) key = 'bright';
    const n = a.boss ? 5 : a.elite ? 2 : 1;
    for (let i = 0; i < n; i++) spawnDrop(a.pos.x + (Math.random() - 0.5) * 1.2, a.pos.z + (Math.random() - 0.5) * 1.2, key);
  }

  function spawnDrop(x, z, key) {
    const color = key === 'lantern' ? 0xe0a24a : key === 'bright' ? 0x7ec8ff : 0xd7d0c2;
    let mesh;
    if (G['dun/coin']) {
      mesh = G['dun/coin'].scene.clone(true);
      mesh.scale.setScalar(key === 'ash' ? 1.6 : 2.2);
    } else mesh = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({ color }));
    mesh.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(color); o.material.emissiveIntensity = 0.4; } });
    mesh.position.set(x, 0.4, z);
    scene.add(mesh);
    sim.drops.push({ mesh, key, x, z, t: Math.random() * 3 });
  }

  function makeHero(id, save) {
    const def = HEROES[id];
    const rec = save.roster[id] || { lv: 1, gear: {} };
    const st = heroStats(def, rec.lv || 1, rec.gear);
    const c = makeChar(def.model, 1.75 * def.scale, def.tint);
    attachGear(c, def.gear);
    if (def.cape) addCape(c.holder, def.cape, def.wide || 0.5);
    play(c, 'idle');
    const h = {
      id, name: def.name, role: def.role, ally: true, leader: id === sim.leaderId,
      pos: new THREE.Vector3(), facing: 0, char: c, def, skills: def.skills.slice(),
      hp: st.maxHp, maxHp: st.maxHp, dmg: st.dmg, armor: st.armor, crit: st.crit, heal: st.heal,
      speed: st.speed, range: st.range, atkInt: st.atk, radius: 0.46 * def.scale,
      cd: {}, atkT: 0, stun: 0, wardT: 0, markT: 0, hotT: 0, buffT: 0, down: false,
      scale: def.scale, moving: false, dash: null, pending: null,
    };
    c.holder.scale.setScalar(1);
    sim.heroes.push(h);
    applyStyle(h);
    return h;
  }

  function makeFoe(id, x, z, boss) {
    const def = boss ? BOSSES[id] : FOES[id];
    if (!def) return null;
    const mul = sim.mul || 1;
    const c = makeChar(def.model, 1.7 * def.scale * (boss ? 1 : 1), def.tint || null);
    if (def.gear) attachGear(c, def.gear === true ? 'both' : def.gear);
    if (def.ghost) c.obj.traverse((o) => {
      if (!o.isMesh) return;
      o.material.transparent = true;
      o.material.opacity = 0.88;
      o.material.color.setHex(0x2a1848);
      o.material.emissive = new THREE.Color(def.eyes || 0xaa66ee);
      o.material.emissiveIntensity = 0.55;
      o.userData.em = o.material.emissive.clone();
      o.userData.emI = 0.45;
    });
    if (def.eyes) addEyes(c.holder, def.eyes, 1.7 * def.scale * 0.72, 0.18 * def.scale);
    play(c, 'idle');
    c.mixer.update(Math.random());
    const e = {
      id, name: def.name, title: def.title || '', ally: false, boss: !!boss, elite: !!def.elite,
      pos: new THREE.Vector3(x, 0, z), facing: Math.random() * 6, char: c, def,
      hp: Math.round(def.hp * mul), maxHp: Math.round(def.hp * mul), dmg: def.dmg * (boss ? mul : (1 + (mul - 1) * 0.65)),
      armor: def.armor, speed: def.speed * (eSpeed(def)), range: def.range, radius: 0.42 * def.scale,
      atkT: 0.4 + Math.random(), stun: 0, wardT: 0, markT: 0, down: false, deathT: 0,
      scale: def.scale, ranged: !!def.ranged, ghost: !!def.ghost,
      slam: def.slam || null, slamT: def.slam ? def.slam.every * 0.7 : 0,
      rain: def.rain || null, rainT: def.rain ? 2.5 : 0,
      summon: def.summon || null, summonDone: false, enrageAt: def.enrage || 0, enraged: false,
      summoned: false, pending: null, moving: false,
    };
    c.holder.position.copy(e.pos);
    sim.foes.push(e);
    return e;
  }
  function eSpeed(def) { return 1; }

  function disposeActor(a) {
    scene.remove(a.char.holder);
    a.char.holder.traverse((o) => { if (o.isSprite && o.material) o.material.dispose(); });
  }

  function clearFoes() {
    for (const e of sim.foes) disposeActor(e);
    sim.foes = [];
    sim.focus = null;
  }

  function clearHeroes() {
    for (const h of sim.heroes) disposeActor(h);
    sim.heroes = [];
  }

  function spawnParty(save, x, z) {
    clearHeroes();
    sim.leaderId = save.leader;
    const ids = save.party.filter(Boolean);
    if (!ids.includes(sim.leaderId)) sim.leaderId = ids[0];
    ids.forEach((id, i) => {
      const h = makeHero(id, save);
      const ang = i / Math.max(1, ids.length) * Math.PI * 2;
      h.pos.set(x + Math.sin(ang) * 2.3, 0, z + Math.cos(ang) * 2.3);
      if (h.leader) h.pos.set(x, 0, z);
      h.char.holder.position.copy(h.pos);
    });
  }

  function spawnPack(pack) {
    for (const p of pack) makeFoe(p.id, p.x, p.z, p.boss);
    sim.cleared = living(sim.foes).length === 0;
  }

  function auto(a, tgt) {
    if (!tgt || tgt.down || a.atkT > 0) return;
    if (a.leader) sim.coachSwing = (sim.coachSwing | 0) + 1;
    face(a, tgt.pos.x, tgt.pos.z);
    a.atkT = a.atkInt || 1.05;
    const ranged = a.range > 4;
    if (ranged) {
      play(a.char, 'holding-right-shoot', true, 1.3);
      const col = a.role === 'Mage' ? 0xd0a0ff : 0xffb060;
      launch(a, a.pos.x, a.pos.z, tgt.pos.x, tgt.pos.z, a.role === 'Mage' ? 18 : 14, a.dmg, 'foes', col, 0);
    } else {
      play(a.char, 'attack-melee-right', true, 1.35);
      a.pending = { t: 0.18, fn: () => { if (!tgt.down && dist(a, tgt) < a.range + tgt.radius + 0.8) strike(tgt, a.dmg, a); } };
    }
  }

  function castSkill(a, id, tgt) {
    const sk = SKILLS[id];
    if (!sk || a.down || a.stun > 0) return false;
    if ((a.cd[id] || 0) > 0) return false;
    if (sk.range > 0) {
      tgt = tgt && !tgt.down ? tgt : nearest(a, a.ally ? sim.foes : sim.heroes, sk.range + 0.5);
      if (!tgt) return false;
      if (dist(a, tgt) > sk.range + 0.45) return false;
    }
    a.cd[id] = sk.cd;
    const heavy = id === 'oath' || id === 'bash';
    if (id === 'bash') {
      face(a, tgt.pos.x, tgt.pos.z); play(a.char, 'attack-melee-left', true, 1.4);
      ring(tgt.pos.x, tgt.pos.z, 1.3, 0x9fd0ff, 0.28);
      strike(tgt, a.dmg * 1.75, a, { stun: 1.25, heavy: true });
      ev('snd', { n: 'bash' });
    } else if (id === 'bulwark') {
      for (const h of living(sim.heroes)) if (dist(a, h) < 5) h.wardT = Math.max(h.wardT, 5);
      dome(a.pos.x, a.pos.z, 0x8ecbff);
      ev('snd', { n: 'whoosh' });
      ev('toast', { text: 'Bulwark', sub: 'The squad is braced.' });
    } else if (id === 'cleave') {
      play(a.char, 'attack-melee-right', true, 1.5);
      ring(a.pos.x, a.pos.z, 3.3, 0xffc14a, 0.35);
      for (const e of living(sim.foes)) if (dist(a, e) < 3.3 + e.radius) strike(e, a.dmg * 1.25, a);
      ev('snd', { n: 'cleave' });
    } else if (id === 'charge') {
      if (!tgt || dist(a, tgt) < 2.5) { a.cd[id] = 0; ev('toast', { text: 'Too close to charge.' }); return false; }
      a.dash = { target: tgt, t: 0 };
      play(a.char, 'sprint', false, 1.6);
      ev('snd', { n: 'whoosh' });
    } else if (id === 'oath') {
      face(a, tgt.pos.x, tgt.pos.z); play(a.char, 'attack-melee-right', true, 1.1);
      strike(tgt, a.dmg * 2.25, a, { heavy: true });
      ring(tgt.pos.x, tgt.pos.z, 2.4, 0xf0c14a, 0.4);
      for (const e of living(sim.foes)) if (e !== tgt && dist(tgt, e) < 2.3) strike(e, a.dmg * 0.7, a);
      sim.shake = Math.max(sim.shake, 0.28);
      ev('snd', { n: 'bash' });
    } else if (id === 'judgment') {
      tgt.markT = 6.5;
      pillar(tgt.pos.x, tgt.pos.z, 0xffd56a, 0.9);
      strike(tgt, a.dmg * 0.45, a);
      ev('toast', { text: 'Judgment', sub: tgt.name + ' is marked.' });
      ev('snd', { n: 'bell' });
    } else if (id === 'flask') {
      play(a.char, 'holding-right-shoot', true, 1.2);
      launch(a, a.pos.x, a.pos.z, tgt.pos.x, tgt.pos.z, 12, a.dmg * 0.7, 'pool', 0xff7a28, 1);
      ev('snd', { n: 'whoosh' });
    } else if (id === 'flare') {
      for (const h of living(sim.heroes)) h.buffT = 6;
      ring(a.pos.x, a.pos.z, 4.5, 0xffc56a, 0.5);
      ev('toast', { text: 'Beacon Flare', sub: 'The squad hits harder.' });
      ev('snd', { n: 'level' });
    } else if (id === 'poultice') {
      const list = living(sim.heroes).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp);
      const who = list[0];
      if (who) { heal(who, who.maxHp * 0.3 * (a.heal || 1)); pillar(who.pos.x, who.pos.z, 0x8dffb0, 0.7); }
    } else if (id === 'moss') {
      for (const h of living(sim.heroes)) h.hotT = 6;
      ring(a.pos.x, a.pos.z, 4, 0x7dff9a, 0.45);
      ev('snd', { n: 'heal' });
    } else if (id === 'bolt') {
      play(a.char, 'holding-right-shoot', true, 1.5);
      launch(a, a.pos.x, a.pos.z, tgt.pos.x, tgt.pos.z, 22, a.dmg * 1.85, 'foes', 0xe4c0ff, 0);
      ev('snd', { n: 'whoosh' });
    } else if (id === 'crowfall') {
      tell(tgt.pos.x, tgt.pos.z, 3.1, 0.72, a.dmg * 2.35, 'foes', a);
      ev('snd', { n: 'whoosh' });
    }
    return true;
  }

  function tryAllySkills(a, tgt) {
    const d = tgt ? dist(a, tgt) : 99;
    const ready = (i) => (a.cd[a.skills[i]] || 0) <= 0;
    if (a.role === 'Tank') {
      if (ready(1) && living(sim.foes).length && (a.hp < a.maxHp * 0.7 || living(sim.heroes).some((h) => h.hp < h.maxHp * 0.5))) castSkill(a, a.skills[1]);
      else if (tgt && ready(0) && d < 2.6) castSkill(a, a.skills[0], tgt);
    } else if (a.role === 'Melee') {
      if (tgt && ready(1) && d > 4.2 && d < 11) castSkill(a, a.skills[1], tgt);
      else if (tgt && ready(0) && d < 3.2) castSkill(a, a.skills[0], tgt);
    } else if (a.role === 'Bruiser') {
      if (tgt && ready(1) && d < 9 && tgt.markT <= 0) castSkill(a, a.skills[1], tgt);
      else if (tgt && ready(0) && d < 2.7) castSkill(a, a.skills[0], tgt);
    } else if (a.role === 'Ranged') {
      if (ready(1) && living(sim.foes).length && a.buffT <= 0) castSkill(a, a.skills[1]);
      else if (tgt && ready(0) && d < 11) castSkill(a, a.skills[0], tgt);
    } else if (a.role === 'Mage') {
      if (tgt && ready(1) && d < 11) castSkill(a, a.skills[1], tgt);
      else if (tgt && ready(0) && d < 12) castSkill(a, a.skills[0], tgt);
    }
  }

  function follow(h, dt) {
    const L = leader();
    if (!L) return;
    let sx = 0;
    let sz = -2.2;
    if (h.role === 'Tank' && !h.leader) { sz = 2.1; sx = 0; }
    else {
      const i = Math.max(0, sim.heroes.indexOf(h) - (sim.heroes[0]?.leader ? 1 : 0));
      const s = SLOTS[i] || SLOTS[2];
      sx = s[0]; sz = s[1];
    }
    const fx = Math.sin(L.facing);
    const fz = Math.cos(L.facing);
    const rx = fz;
    const rz = -fx;
    const tx = L.pos.x + rx * sx + fx * sz;
    const tz = L.pos.z + rz * sx + fz * sz;
    const dx = tx - h.pos.x;
    const dz = tz - h.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 12) { h.pos.x = tx; h.pos.z = tz; }
    else if (d > 0.45) move(h, dx / d, dz / d, h.speed, dt);
  }

  function updateDash(a, dt) {
    const t = a.dash.target;
    if (!t || t.down || a.dash.t > 0.85) { a.dash = null; return; }
    const dx = t.pos.x - a.pos.x;
    const dz = t.pos.z - a.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.5 + t.radius) {
      strike(t, a.dmg * 1.2, a, { stun: 0.9, heavy: true });
      ring(t.pos.x, t.pos.z, 2, 0xffffff, 0.3);
      a.dash = null;
      play(a.char, 'attack-melee-right', true, 1.4);
      return;
    }
    move(a, dx / d, dz / d, 22, dt);
    a.dash.t += dt;
    burst(new THREE.Vector3(a.pos.x, 0.4, a.pos.z), 0xd8c8a8, 1, { speed: 1, up: 0.4, life: 0.25, soft: true });
  }

  function updateLeader(dt) {
    const h = leader();
    if (!h || h.down || sim.hold) return;
    if (h.dash) { updateDash(h, dt); return; }
    h.moving = false;
    if (h.stun > 0) return;
    const mx = sim.move.x;
    const mz = sim.move.z;
    if (mx * mx + mz * mz > 0.04) {
      h.dest = null;
      const len = Math.hypot(mx, mz);
      move(h, mx / len, mz / len, h.speed, dt);
    } else if (h.dest) {
      const dx = h.dest.x - h.pos.x;
      const dz = h.dest.z - h.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.5) h.dest = null;
      else move(h, dx / d, dz / d, h.speed, dt);
    } else if (sim.mode === 'run' && sim.focus && !sim.focus.down) {
      const d = dist(h, sim.focus);
      if (d > h.range + 0.2) {
        const dx = sim.focus.pos.x - h.pos.x;
        const dz = sim.focus.pos.z - h.pos.z;
        move(h, dx / d, dz / d, h.speed * 0.95, dt);
      }
    }
    if (sim.queued && sim.focus && dist(h, sim.focus) <= (SKILLS[sim.queued].range || 2) + 0.4) {
      const q = sim.queued; sim.queued = null; castSkill(h, q, sim.focus);
    }
    if (sim.mode === 'run') {
      const tgt = sim.focus && !sim.focus.down && dist(h, sim.focus) <= h.range + 0.35 ? sim.focus : nearest(h, sim.foes, h.range + 0.25);
      if (tgt) auto(h, tgt);
    }
    if (!h.moving && h.char.lock <= 0 && !h.dash) play(h.char, 'idle');
  }

  function updateAlly(h, dt) {
    if (h.leader || h.down || sim.hold) return;
    h.moving = false;
    if (h.dash) { updateDash(h, dt); return; }
    if (h.stun > 0) return;
    if (h.role === 'Healer' && sim.mode === 'run') {
      const hurt = living(sim.heroes).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0];
      if (hurt && hurt.hp < hurt.maxHp * 0.78 && (h.cd[h.skills[0]] || 0) <= 0) castSkill(h, h.skills[0], hurt);
      else if ((h.cd[h.skills[1]] || 0) <= 0 && living(sim.heroes).some((a) => a.hp < a.maxHp * 0.92)) castSkill(h, h.skills[1]);
    }
    const tgt = sim.mode === 'run' ? ((sim.focus && !sim.focus.down && dist(h, sim.focus) < 16) ? sim.focus : nearest(h, sim.foes, h.role === 'Healer' ? 8 : 13)) : null;
    if (tgt && h.role !== 'Healer') {
      const d = dist(h, tgt);
      const ranged = h.range > 4;
      if (d > h.range) move(h, (tgt.pos.x - h.pos.x) / d, (tgt.pos.z - h.pos.z) / d, h.speed, dt);
      else if (ranged && d < h.range * 0.42) move(h, (h.pos.x - tgt.pos.x) / d, (h.pos.z - tgt.pos.z) / d, h.speed * 0.8, dt);
      else {
        tryAllySkills(h, tgt);
        auto(h, tgt);
      }
    } else if (tgt && h.role === 'Healer') {
      const d = dist(h, tgt);
      if (d < 5.5) move(h, (h.pos.x - tgt.pos.x) / (d || 1), (h.pos.z - tgt.pos.z) / (d || 1), h.speed, dt);
      else follow(h, dt);
    } else follow(h, dt);
    if (h.role === 'Tank' && tgt) { /* already closing */ }
    if (!h.moving && h.char.lock <= 0) play(h.char, 'idle');
  }

  function updateFoe(e, dt) {
    if (e.down) {
      e.deathT += dt;
      const k = Math.min(1, e.deathT / 0.85);
      e.char.holder.scale.setScalar(1 - k * 0.55);
      e.char.holder.position.y = k * 1.1;
      e.char.obj.traverse((o) => {
        if (o.isMesh && o.material) { o.material.transparent = true; o.material.opacity = Math.max(0, 1 - k); }
      });
      if (e.deathT > 0.95) e.char.holder.visible = false;
      return;
    }
    if (sim.hold) return;
    if (sim.coachCalm) {
      e.moving = false;
      if (e.char.lock <= 0) play(e.char, 'idle');
      return;
    }
    e.moving = false;
    const heroes = living(sim.heroes);
    if (!heroes.length || e.stun > 0) {
      if (e.char.lock <= 0) play(e.char, 'idle');
      return;
    }
    let target = null;
    let best = 1e9;
    for (const h of heroes) {
      let d = dist(e, h);
      if (h.role === 'Tank') d -= 2.6;
      if (d < best) { best = d; target = h; }
    }
    const d = dist(e, target);
    if (e.slam) {
      e.slamT -= dt;
      if (e.slamT <= 0 && d < 8) {
        e.slamT = e.slam.every * (e.enraged ? 0.75 : 1);
        tell(e.pos.x, e.pos.z, e.slam.radius, e.slam.windup, e.slam.dmg * (sim.mul || 1), 'heroes', e);
        e.stun = e.slam.windup * 0.9;
        play(e.char, 'crouch', true, 0.8);
        ev('toast', { text: '', sub: e.name + ' is winding up. Step out of the red.' });
      }
    }
    if (e.rain) {
      e.rainT -= dt;
      if (e.rainT <= 0) {
        e.rainT = e.rain.every * (e.enraged ? 0.8 : 1);
        const hop = heroes[Math.floor(Math.random() * heroes.length)];
        tell(hop.pos.x, hop.pos.z, e.rain.radius, e.rain.windup, e.rain.dmg * (sim.mul || 1), 'heroes', e);
        if (e.hp < e.maxHp * 0.5) tell(hop.pos.x + (Math.random() - 0.5) * 4, hop.pos.z + (Math.random() - 0.5) * 4, e.rain.radius * 0.85, e.rain.windup + 0.25, e.rain.dmg, 'heroes', e);
      }
    }
    if (e.summon && !e.summonDone && e.hp < e.maxHp * e.summon.at) {
      e.summonDone = true;
      for (let k = 0; k < e.summon.n; k++) {
        const s = makeFoe(e.summon.type, e.pos.x + (k ? 2 : -2), e.pos.z + 1.2, false);
        if (s) { s.summoned = true; s.hp = Math.round(s.hp * 0.7); s.maxHp = s.hp; }
      }
      ev('toast', { text: e.name, sub: e.summon.text });
    }
    if (e.enrageAt && !e.enraged && e.hp < e.maxHp * e.enrageAt) {
      e.enraged = true;
      e.speed = e.def.speed * 1.28;
      flash(e.char, 0xff3030, 0.4);
      sim.shake = Math.max(sim.shake, 0.3);
      ev('snd', { n: 'bell' });
      ev('toast', { text: e.name + ' is enraged', sub: 'Do not stand in the red.' });
    }
    if (e.stun > 0) return;
    if (e.ranged) {
      if (d > e.range) move(e, (target.pos.x - e.pos.x) / d, (target.pos.z - e.pos.z) / d, e.speed, dt);
      else if (d < 3.2) move(e, (e.pos.x - target.pos.x) / d, (e.pos.z - target.pos.z) / d, e.speed, dt);
      else if (e.atkT <= 0) {
        e.atkT = 1.55;
        face(e, target.pos.x, target.pos.z);
        play(e.char, 'holding-right-shoot', true, 1.1);
        launch(e, e.pos.x, e.pos.z, target.pos.x, target.pos.z, 11, e.dmg, 'heroes', 0xc080ff, 0);
      }
    } else if (d > e.range) {
      move(e, (target.pos.x - e.pos.x) / (d || 1), (target.pos.z - e.pos.z) / (d || 1), e.speed * (e.enraged ? 1.15 : 1), dt);
    } else if (e.atkT <= 0) {
      e.atkT = e.enraged ? 0.95 : 1.35;
      face(e, target.pos.x, target.pos.z);
      play(e.char, 'attack-melee-right', true, 1.15);
      e.pending = { t: 0.28, fn: () => { if (!target.down && dist(e, target) < e.range + 0.9) { strike(target, e.dmg, null); ev('snd', { n: 'hurt' }); } } };
    }
    if (!e.moving && e.char.lock <= 0) play(e.char, 'idle');
  }

  function tickPending(a, dt) {
    if (!a.pending) return;
    a.pending.t -= dt;
    if (a.pending.t <= 0) { const fn = a.pending.fn; a.pending = null; fn(); }
  }

  function updateShots(dt) {
    for (const s of [...sim.shots]) {
      s.t += dt;
      s.life -= dt;
      s.pos.x += s.vx * dt;
      s.pos.z += s.vz * dt;
      s.pos.y = s.y0 + (s.arc ? Math.sin(Math.min(1, s.t / (s.t + s.life)) * Math.PI) * 1.6 : 0);
      if (s.light) s.light.position.copy(s.pos);
      const list = s.hits === 'heroes' ? sim.heroes : sim.foes;
      if (s.hits === 'pool') {
        if (s.life < 0.35) { pool(s.pos.x, s.pos.z, 2.55, 4.2, (s.src.dmg || 12) * 0.35, 0xff6a20); endShot(s); }
        continue;
      }
      let hit = null;
      for (const o of list) {
        if (o.down) continue;
        if (Math.hypot(o.pos.x - s.pos.x, o.pos.z - s.pos.z) < s.r + o.radius) { hit = o; break; }
      }
      if (hit) { strike(hit, s.dmg, s.src && s.src.ally ? s.src : null); endShot(s); }
      else if (s.life <= 0) endShot(s);
    }
  }

  function endShot(s) {
    scene.remove(s.mesh);
    if (s.light) scene.remove(s.light);
    s.mesh.material.dispose();
    sim.shots.splice(sim.shots.indexOf(s), 1);
  }

  function updateZones(dt) {
    for (const z of [...sim.zones]) {
      z.t += dt;
      z.tick -= dt;
      z.mesh.material.opacity = 0.4 * (1 - z.t / z.life);
      if (z.light) z.light.intensity = 8 * (1 - z.t / z.life);
      if (z.tick <= 0) {
        z.tick = 0.4;
        for (const e of living(sim.foes)) if (Math.hypot(e.pos.x - z.x, e.pos.z - z.z) < z.r) strike(e, z.dmg, null);
      }
      if (z.t >= z.life) {
        scene.remove(z.mesh); scene.remove(z.light);
        z.mesh.geometry.dispose(); z.mesh.material.dispose();
        sim.zones.splice(sim.zones.indexOf(z), 1);
      }
    }
  }

  function updateTells(dt) {
    for (const t of [...sim.tells]) {
      t.t += dt;
      const f = Math.min(1, t.t / t.windup);
      t.fill.scale.set(Math.max(0.04, f), 1, Math.max(0.04, f));
      if (t.edge) t.edge.material.opacity = 0.65 + Math.sin(t.t * 16) * 0.35;
      if (t.t < t.windup) continue;
      const list = t.hits === 'foes' ? sim.foes : sim.heroes;
      for (const o of living(list)) {
        if (Math.hypot(o.pos.x - t.x, o.pos.z - t.z) < t.radius - 0.15) strike(o, t.dmg, t.hits === 'foes' ? t.src : null, { heavy: true });
      }
      ring(t.x, t.z, t.radius, t.hits === 'foes' ? 0xc080ff : 0xff6a3a, 0.35);
      burst(new THREE.Vector3(t.x, 0.4, t.z), 0xff8a40, 16, { speed: t.radius, up: 2.5, life: 0.4 });
      sim.shake = Math.max(sim.shake, 0.2);
      scene.remove(t.base); scene.remove(t.fill); if (t.edge) scene.remove(t.edge);
      sim.tells.splice(sim.tells.indexOf(t), 1);
    }
  }

  function updateDrops(dt) {
    const L = leader();
    for (const d of [...sim.drops]) {
      d.t += dt;
      d.mesh.rotation.y += dt * 2;
      d.mesh.position.y = 0.35 + Math.sin(d.t * 3) * 0.08;
      if (!L || L.down) continue;
      const dx = L.pos.x - d.x;
      const dz = L.pos.z - d.z;
      const distL = Math.hypot(dx, dz);
      if (distL < 16) {
        d.x += dx / distL * 14 * dt;
        d.z += dz / distL * 14 * dt;
        d.mesh.position.x = d.x; d.mesh.position.z = d.z;
      }
      if (distL < 1.15) {
        if (sim.run) sim.run.shards[d.key] = (sim.run.shards[d.key] || 0) + 1;
        ev('snd', { n: d.key === 'ash' ? 'coin' : 'loot' });
        ev('float', { text: d.key === 'lantern' ? '+Lantern' : d.key === 'bright' ? '+Bright' : '+Ash', x: L.pos.x, y: 2.4, z: L.pos.z, kind: 'loot' });
        scene.remove(d.mesh);
        sim.drops.splice(sim.drops.indexOf(d), 1);
      }
    }
  }

  function sync(a, dt) {
    const c = a.char;
    c.lock = Math.max(0, c.lock - dt);
    if (c.flash > 0) {
      c.flash -= dt;
      if (c.flash <= 0) for (const m of c.mats) { m.emissive.copy(m.userData ? new THREE.Color(0) : m.emissive); }
      // materials store base on the mesh; reset to black-ish unless ghost rim
      if (c.flash <= 0) for (const o of c.obj ? [] : []) void o;
    }
    if (c.flash <= 0 && !a.down) {
      c.obj.traverse((o) => {
        if (o.isMesh && o.userData && o.userData.em) {
          o.material.emissive.copy(o.userData.em);
          o.material.emissiveIntensity = o.userData.emI || 0;
        }
      });
    }
    if (!a.down && a.squash > 0) {
      a.squash -= dt;
      const s = 1 + Math.sin((0.16 - a.squash) * 28) * 0.07;
      c.holder.scale.set(s, Math.max(0.8, 2 - s), s);
    } else if (!a.down && Math.abs(c.holder.scale.x - 1) > 0.001 && a.squash <= 0) {
      c.holder.scale.setScalar(1);
    }
    if (a.ghost && !a.down) a.pos.y = 0.25 + Math.sin(sim.t * 2 + a.pos.x) * 0.12;
    else if (!a.down) a.pos.y = 0;
    c.holder.position.set(a.pos.x, a.down && !a.ally ? c.holder.position.y : a.pos.y || 0, a.pos.z);
    if (a.ally && !a.down && a._style && a._style.trailColor != null && (a.moving || a.atkT > 0.12)) {
      a._trailCd = (a._trailCd || 0) - dt;
      if (a._trailCd <= 0) {
        a._trailCd = 0.08;
        burst({ x: a.pos.x, y: 0.85, z: a.pos.z }, a._style.trailColor, 4, { life: 0.34, speed: 0.7, up: 0.45, grav: 1.5, soft: true });
      }
    }
    if (!a.down) {
      let dr = a.facing - c.holder.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      c.holder.rotation.y += dr * Math.min(1, dt * 12);
    }
    c.holder.rotation.z = !a.down && a.stun > 0 ? Math.sin(sim.t * 28) * 0.05 : 0;
    c.mixer.update(dt);
  }

  function update(dt) {
    sim.t += dt;
    sim.draught.cd = Math.max(0, sim.draught.cd - dt);
    for (const h of sim.heroes) {
      h.stun = Math.max(0, h.stun - dt);
      h.atkT -= dt;
      h.wardT = Math.max(0, h.wardT - dt);
      h.markT = Math.max(0, h.markT - dt);
      h.buffT = Math.max(0, h.buffT - dt);
      for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - dt);
      if (h.hotT > 0 && !h.down) {
        h.hotT -= dt;
        h._hot = (h._hot || 0) + dt;
        if (h._hot > 0.75) {
          h._hot = 0;
          const n = Math.max(1, Math.round(h.maxHp * 0.03));
          h.hp = Math.min(h.maxHp, h.hp + n);
        }
      }
      tickPending(h, dt);
    }
    for (const e of sim.foes) { e.stun = Math.max(0, e.stun - dt); e.atkT -= dt; tickPending(e, dt); }
    if (!sim.hold) {
      updateLeader(dt);
      for (const h of sim.heroes) updateAlly(h, dt);
      for (const e of [...sim.foes]) updateFoe(e, dt);
      separate();
      for (const a of sim.heroes.concat(sim.foes)) if (!a.down) clampPos(a);
    }
    updateShots(dt);
    updateZones(dt);
    updateTells(dt);
    updateDrops(dt);
    for (const a of sim.heroes.concat(sim.foes)) sync(a, dt);
    for (const fx of [...sim.fx]) {
      fx.t += dt;
      fx.update(Math.min(1, fx.t / fx.life));
      if (fx.t >= fx.life) { scene.remove(fx.m); fx.m.geometry?.dispose(); fx.m.material?.dispose(); sim.fx.splice(sim.fx.indexOf(fx), 1); }
    }
    parts.tick(dt);
    if (sim.focus && sim.focus.down) sim.focus = null;
  }

  function makeParts() {
    function layer(additive) {
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(PMAX * 3);
      const col = new Float32Array(PMAX * 3);
      pos.fill(-999);
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.PointsMaterial({
        size: 7, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false,
        map: glow(), blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const pts = new THREE.Points(geo, m);
      pts.frustumCulled = false;
      scene.add(pts);
      return { pts, pos, col, free: Array.from({ length: PMAX }, (_, i) => PMAX - 1 - i), live: [] };
    }
    const hot = layer(true);
    const soft = layer(false);
    return {
      hot, soft,
      budget(n) { return sim.lowFx ? Math.ceil(n * 0.45) : n; },
      tick(dt) {
        for (const L of [hot, soft]) {
          for (let k = L.live.length - 1; k >= 0; k--) {
            const q = L.live[k];
            q.t += dt;
            const i3 = q.i * 3;
            if (q.t >= q.life || q.y < 0) { L.pos[i3 + 1] = -999; L.free.push(q.i); L.live.splice(k, 1); continue; }
            q.vy -= q.g * dt;
            q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
            const f = 1 - q.t / q.life;
            L.pos[i3] = q.x; L.pos[i3 + 1] = q.y; L.pos[i3 + 2] = q.z;
            L.col[i3] = q.r * f; L.col[i3 + 1] = q.gg * f; L.col[i3 + 2] = q.b * f;
          }
          L.pts.geometry.attributes.position.needsUpdate = true;
          L.pts.geometry.attributes.color.needsUpdate = true;
        }
      },
    };
  }

  return {
    sim,
    leader,
    setLeader,
    cycleLeader,
    harm(id, raw) {
      const h = (id && sim.heroes.find((a) => a.id === id)) || leader();
      if (!h || h.down) return false;
      strike(h, raw == null ? 1e6 : raw, null);
      return !!h.down;
    },
    spawnParty,
    refreshLooks() { for (const h of sim.heroes) applyStyle(h); },
    clearFoes,
    clearHeroes,
    spawnPack,
    update,
    cast(i) {
      const h = leader();
      if (!h || h.down || sim.hold) return;
      const id = h.skills[i];
      if (!id) return;
      if ((h.cd[id] || 0) > 0) return;
      sim.coachCast = (sim.coachCast | 0) + 1;
      const sk = SKILLS[id];
      let tgt = sim.focus && !sim.focus.down ? sim.focus : nearest(h, sim.foes, (sk.range || 8) + 1);
      if (sk.range > 0 && !tgt) { ev('toast', { text: 'No foe in reach.' }); return; }
      if (sk.range > 0 && dist(h, tgt) > sk.range + 0.3) {
        sim.focus = tgt;
        h.dest = tgt.pos.clone();
        sim.queued = id;
        return;
      }
      castSkill(h, id, tgt);
    },
    draught() {
      const h = leader();
      if (!h || h.down || sim.draught.n <= 0 || sim.draught.cd > 0) {
        if (sim.draught.n <= 0) ev('toast', { text: 'No draughts left. The beacon refills them.' });
        return;
      }
      sim.draught.n -= 1;
      sim.draught.cd = 12;
      heal(h, h.maxHp * 0.4);
      pillar(h.pos.x, h.pos.z, 0xb0ffc8, 0.6);
    },
    vacuum() {
      if (!sim.run) return 0;
      let n = 0;
      for (const d of [...sim.drops]) {
        sim.run.shards[d.key] = (sim.run.shards[d.key] || 0) + 1;
        scene.remove(d.mesh);
        n++;
      }
      sim.drops = [];
      return n;
    },
    smash() {
      for (const e of [...sim.foes]) if (!e.down) { e.hp = 1; strike(e, 9999, leader(), { heavy: true }); }
    },
    focusAt(x, y, project) {
      let best = null;
      let bd = 46;
      for (const e of sim.foes) {
        if (e.down || !e.char.holder.visible) continue;
        const s = project(e.pos, 1.2);
        if (!s) continue;
        const d = Math.hypot(s.x - x, s.y - y);
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    },
    setFocus(e) { sim.focus = e; },
    place(x, z) {
      const L = leader();
      sim.heroes.forEach((h, i) => {
        h.down = false;
        h.hp = h.maxHp;
        h.stun = 0;
        h.pos.set(x + (h.leader ? 0 : (i - 1) * 1.2), 0, z + (h.leader ? 0 : -1.4));
        h.char.holder.visible = true;
        h.char.holder.position.copy(h.pos);
        play(h.char, 'idle');
      });
      if (L) L.pos.set(x, 0, z);
    },
  };
}
