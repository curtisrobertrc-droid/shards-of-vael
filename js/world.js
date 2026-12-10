import * as THREE from 'three';
import { THEMES } from './data.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmpM = new THREE.Matrix4();
const tmpP = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpV = new THREE.Vector3();

let flameTex = null;
function flameTexture() {
  if (flameTex) return flameTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 38, 2, 32, 34, 30);
  gr.addColorStop(0, 'rgba(255,236,190,1)');
  gr.addColorStop(0.35, 'rgba(255,150,40,0.85)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  flameTex = new THREE.CanvasTexture(c);
  return flameTex;
}

export function addFlame(parent, x, y, z, size, color) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flameTexture(), color: color || 0xffaa66, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.position.set(x, y, z);
  s.scale.set(size, size * 1.35, 1);
  s.userData.base = size;
  parent.add(s);
  return s;
}

function stamp(G, path, items, parent, shadow = true) {
  if (!items.length || !G[path]) return;
  const root = G[path].scene;
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    const im = new THREE.InstancedMesh(m.geometry, m.material, items.length);
    items.forEach((it, i) => {
      tmpQ.setFromAxisAngle(UP, it.r || 0);
      const s = it.s || 1;
      tmpS.set(s, it.sy ?? s, s);
      tmpV.set(it.x, it.y || 0, it.z);
      tmpP.compose(tmpV, tmpQ, tmpS);
      tmpM.multiplyMatrices(tmpP, m.matrixWorld);
      im.setMatrixAt(i, tmpM);
    });
    im.castShadow = shadow;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    parent.add(im);
  }
}

function cloneProp(G, path, x, z, s = 1, r = 0, y = 0) {
  const o = G[path].scene.clone(true);
  o.position.set(x, y, z);
  o.scale.setScalar(s);
  o.rotation.y = r;
  return o;
}

export function buildHub(G) {
  const group = new THREE.Group();
  group.name = 'hub';
  const lamps = [];
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#6d7a46';
  g.fillRect(0, 0, 1024, 1024);
  const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = rnd(i) < 0.5 ? 'rgba(70,90,40,0.28)' : 'rgba(150,130,70,0.22)';
    g.beginPath();
    g.arc(rnd(i + 3) * 1024, rnd(i + 9) * 1024, 3 + rnd(i + 5) * 16, 0, 7);
    g.fill();
  }
  g.strokeStyle = '#4a4034';
  g.lineWidth = 28;
  g.beginPath();
  g.moveTo(512, 430);
  g.lineTo(780, 512);
  g.stroke();
  g.fillStyle = '#4e463a';
  g.beginPath();
  g.arc(512, 512, 70, 0, 7);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(34, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  const skirt = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshStandardMaterial({ color: 0x7a8f52, roughness: 1 }));
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.03;
  group.add(skirt);

  const fountain = cloneProp(G, 'town/fountain-round', 0, 0, 1.7);
  group.add(fountain);
  const beacon = new THREE.PointLight(0xffb060, 48, 26, 1.4);
  beacon.position.set(0, 3.2, 0);
  group.add(beacon);
  lamps.push(beacon);
  addFlame(group, 0, 2.5, 0, 1.4, 0xffb060);

  const HS = 2.6;
  const houses = [[-10, -7, 0.4], [9, -8, -0.5], [-9, 8, 2.4]];
  const walls = { 'town/wall-wood': [], 'town/wall-wood-door': [], 'town/wall-wood-window-shutters': [], 'town/roof-gable': [] };
  for (const [hx, hz, hr] of houses) {
    walls['town/wall-wood-door'].push({ x: hx, z: hz, r: hr, s: HS });
    walls['town/wall-wood-window-shutters'].push({ x: hx, z: hz, r: hr + Math.PI / 2, s: HS });
    walls['town/wall-wood'].push({ x: hx, z: hz, r: hr + Math.PI, s: HS });
    walls['town/wall-wood-window-shutters'].push({ x: hx, z: hz, r: hr - Math.PI / 2, s: HS });
    walls['town/roof-gable'].push({ x: hx, z: hz, y: HS, r: hr, s: HS });
  }
  for (const k in walls) stamp(G, k, walls[k], group);

  group.add(cloneProp(G, 'town/stall-red', -6.2, 4.2, 2.1, 0.8));
  group.add(cloneProp(G, 'town/banner-red', 4.2, -1.2, 2, -0.4));
  group.add(cloneProp(G, 'surv/signpost', 6, 1.2, 2.2, 0.6));
  group.add(cloneProp(G, 'grave/pine-crooked', -16, 6, 2.6, 0.4));
  group.add(cloneProp(G, 'nature/tree_pineTallA', 16, -10, 2.4, 1));
  group.add(cloneProp(G, 'nature/tree_default_dark', -14, -12, 2.5, 2));
  for (const [x, z] of [[4, 3], [-4, -2], [3, -6], [-3, 5]]) {
    group.add(cloneProp(G, 'town/lantern', x, z, 2));
    addFlame(group, x, 3.2, z, 0.55);
    const l = new THREE.PointLight(0xffc080, 14, 10, 1.5);
    l.position.set(x, 2.6, z);
    group.add(l);
    lamps.push(l);
  }
  const gate = cloneProp(G, 'dun/gate', 16.5, 0.2, 2.4, -Math.PI / 2);
  group.add(gate);
  const gateLight = new THREE.PointLight(0xc9a0ff, 14, 10, 1.6);
  gateLight.position.set(16.2, 2.2, 0.2);
  group.add(gateLight);
  lamps.push(gateLight);

  const spots = {
    pip: new THREE.Vector3(-6.2, 0, 2.4),
    edda: new THREE.Vector3(3.2, 0, -2.6),
    board: new THREE.Vector3(-3.4, 0, -5.4),
    gate: new THREE.Vector3(14.2, 0, 0.2),
    camp: new THREE.Vector3(0.8, 0, 5.4),
  };
  // notice board
  const board = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 1 });
  const paper = new THREE.MeshStandardMaterial({ color: 0x8a7e66, roughness: 1 });
  for (const sx of [-0.85, 0.85]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), wood);
    post.position.set(sx, 1.05, 0);
    post.castShadow = true;
    board.add(post);
  }
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 0.08), wood);
  plank.position.set(0, 1.45, 0);
  plank.castShadow = true;
  board.add(plank);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), paper);
  note.position.set(0, 1.5, 0.05);
  board.add(note);
  board.position.copy(spots.board);
  board.rotation.y = 0.5;
  group.add(board);

  const flies = addFireflies(group, 36);
  return { group, lamps, spots, flames: group.children.filter((o) => o.isSprite), flies };
}

function addFireflies(group, n) {
  const pos = new Float32Array(n * 3);
  const base = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    base[i * 3] = (Math.random() - 0.5) * 26;
    base[i * 3 + 1] = 0.5 + Math.random() * 2.4;
    base[i * 3 + 2] = (Math.random() - 0.5) * 26;
    pos[i * 3] = base[i * 3];
    pos[i * 3 + 1] = base[i * 3 + 1];
    pos[i * 3 + 2] = base[i * 3 + 2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xffe7a0, size: 0.16, sizeAttenuation: true, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  pts.userData.base = base;
  group.add(pts);
  return pts;
}

export function tickFireflies(flies, t) {
  if (!flies) return;
  const base = flies.userData.base;
  const arr = flies.geometry.attributes.position.array;
  for (let i = 0; i < base.length; i += 3) {
    arr[i] = base[i] + Math.sin(t * 0.7 + i) * 0.35;
    arr[i + 1] = base[i + 1] + Math.sin(t * 1.6 + i) * 0.18;
    arr[i + 2] = base[i + 2] + Math.cos(t * 0.6 + i) * 0.35;
  }
  flies.geometry.attributes.position.needsUpdate = true;
}

const THEME_PROPS = {
  crypt: ['dun/column', 'grave/candle', 'dun/rocks'],
  thorn: ['dun/wood-structure', 'dun/barrel', 'dun/rocks'],
  ash: ['grave/fire-basket', 'dun/rocks', 'dun/barrel'],
  shrine: ['grave/candle', 'dun/column', 'grave/fire-basket'],
};

export function buildChamber(G, room) {
  const group = new THREE.Group();
  group.name = 'room' + room.index;
  const lamps = [];
  const theme = THEMES[room.theme] || THEMES.crypt;
  const T = 2.5;
  const floors = [];
  const details = [];
  const walls = [];
  const x0 = room.x0;
  const z0 = room.z0;
  const cols = Math.round(room.w / T);
  const rows = Math.round(room.d / T);
  for (let ix = 0; ix < cols; ix++) {
    for (let iz = 0; iz < rows; iz++) {
      const x = x0 + (ix + 0.5) * T;
      const z = z0 + (iz + 0.5) * T;
      (ix * 3 + iz) % 7 === 0 ? details.push({ x, z, s: T, r: (ix % 4) * 1.57 }) : floors.push({ x, z, s: T, r: 0 });
    }
  }
  const vary = (x, z) => {
    const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  const wallAt = (x, z, sy) => walls.push({ x, z, s: T, sy });
  for (let ix = -1; ix <= cols; ix++) {
    const x = x0 + (ix + 0.5) * T;
    wallAt(x, z0 - T * 0.5, 0.7 + vary(x, z0) * 1.35);
    wallAt(x, z0 + room.d + T * 0.5, 0.7 + vary(x, z0 + 9) * 1.35);
  }
  for (let iz = 0; iz < rows; iz++) {
    const z = z0 + (iz + 0.5) * T;
    const gap = Math.abs(z) < 2.2;
    wallAt(x0 - T * 0.5, z, gap ? 0.32 : 0.65 + vary(x0, z) * 1.4);
    wallAt(x0 + room.w + T * 0.5, z, gap ? 0.32 : 0.65 + vary(x0 + 3, z) * 1.4);
  }
  stamp(G, 'dun/floor', floors, group, false);
  stamp(G, 'dun/floor-detail', details, group, false);
  stamp(G, 'dun/wall', walls, group, true);

  // corridor back toward the previous room, so the walk reads as one vault
  if (room.index > 0 || room.x0 > 420) {
    const cx0 = x0 - 8;
    const corr = [];
    for (let ix = 0; ix < 4; ix++) for (let iz = -1; iz <= 1; iz++) corr.push({ x: cx0 + ix * 2.2 + 1, z: iz * 2.1, s: 2.2 });
    stamp(G, 'dun/floor', corr, group, false);
  }

  const props = THEME_PROPS[room.theme] || THEME_PROPS.crypt;
  const decor = [];
  const edge = [
    [2.4, 2.4], [room.w - 2.4, 2.4], [2.4, room.d - 2.4], [room.w - 2.4, room.d - 2.4],
    [room.w * 0.5, 2.1], [room.w * 0.5, room.d - 2.1], [3.2, room.d * 0.5], [room.w - 3.2, room.d * 0.5],
  ];
  edge.forEach(([dx, dz], i) => {
    const path = props[i % props.length];
    decor.push({ path, x: x0 + dx, z: z0 + dz, s: path.includes('candle') ? 1.8 : path.includes('column') ? 1.6 : 1.25, r: i * 0.7 });
  });
  if (G['town/banner-red']) {
    decor.push({ path: 'town/banner-red', x: x0 + 3.4, z: z0 + room.d * 0.35, s: 1.5, r: 0.4 });
    decor.push({ path: 'town/banner-red', x: x0 + room.w - 3.4, z: z0 + room.d * 0.65, s: 1.5, r: -0.6 });
  }
  const by = {};
  for (const d of decor) (by[d.path] ||= []).push(d);
  for (const k in by) stamp(G, k, by[k], group, true);

  const wash = new THREE.Mesh(
    new THREE.PlaneGeometry(room.w - 1.2, room.d - 1.2),
    new THREE.MeshBasicMaterial({ color: theme.lamp, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  wash.rotation.x = -Math.PI / 2;
  wash.position.set(x0 + room.w / 2, 0.045, 0);
  group.add(wash);
  for (let i = 0; i < 5; i++) {
    const dx = 3 + ((i * 37) % Math.max(4, Math.floor(room.w - 6)));
    const dz = 2.5 + ((i * 19) % Math.max(3, Math.floor(room.d - 5)));
    if (Math.abs((z0 + dz)) < 1.6 && dx > room.w * 0.3 && dx < room.w * 0.7) continue;
    const decal = new THREE.Mesh(
      new THREE.CircleGeometry(0.55 + (i % 3) * 0.25, 10),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x2a241c : theme.lamp, transparent: true, opacity: i % 2 ? 0.35 : 0.22, depthWrite: false }),
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(x0 + dx, 0.05, z0 + dz);
    group.add(decal);
  }
  const crystalAt = [[x0 + 3.1, z0 + 3.1], [x0 + room.w - 3.2, z0 + room.d - 3], [x0 + room.w * 0.62, z0 + 2.6]];
  crystalAt.forEach(([x, z], i) => {
    const geo = new THREE.OctahedronGeometry(0.22 + (i === 2 ? 0.1 : 0), 0);
    const mat = new THREE.MeshStandardMaterial({ color: theme.lamp, emissive: new THREE.Color(theme.lamp), emissiveIntensity: 1.1, roughness: 0.25 });
    const gem = new THREE.Mesh(geo, mat);
    gem.position.set(x, 0.48, z);
    gem.rotation.y = i;
    group.add(gem);
    const gl = new THREE.PointLight(theme.lamp, 11, 6.5, 1.8);
    gl.position.set(x, 1.05, z);
    group.add(gl);
    lamps.push(gl);
  });

  const lampPos = [[x0 + 3, 0], [x0 + room.w - 3, 0]];
  if (room.kind === 'boss' || room.kind === 'rest') lampPos.push([x0 + room.w * 0.55, 0]);
  for (const [x, z] of lampPos) {
    addFlame(group, x, 1.15, z, room.kind === 'boss' ? 1.5 : 1.05, theme.lamp);
    const l = new THREE.PointLight(theme.lamp, room.kind === 'boss' ? 28 : 16, 14, 1.4);
    l.position.set(x, 2.2, z);
    group.add(l);
    lamps.push(l);
  }

  let door = null;
  door = cloneProp(G, 'dun/gate', room.x1 + 0.2, 0, 2.15, Math.PI / 2);
  group.add(door);

  let chest = null;
  if (room.kind === 'cache') {
    chest = cloneProp(G, 'dun/chest', room.x0 + room.w * 0.72, 0, 1.6, 0.4);
    group.add(chest);
    const beam = new THREE.PointLight(0xffd27a, 8, 6, 2);
    beam.position.set(chest.position.x, 1.6, chest.position.z);
    group.add(beam);
    lamps.push(beam);
  }
  if (room.kind === 'rest') {
    addFlame(group, room.x0 + room.w * 0.55, 0.8, 0, 1.5, 0x9dffb0);
    const l = new THREE.PointLight(0x9dffb0, 16, 12, 1.5);
    l.position.set(room.x0 + room.w * 0.55, 2, 0);
    group.add(l);
    lamps.push(l);
  }

  return { group, lamps, door, chest, flames: [] };
}

export function dropGroup(scene, built) {
  if (!built) return;
  scene.remove(built.group);
  built.group.traverse((o) => {
    if (o.isSprite && o.material) o.material.dispose();
    if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
    if (o.isInstancedMesh) o.count = 0;
  });
}
