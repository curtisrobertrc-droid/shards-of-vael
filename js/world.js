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
  g.fillStyle = '#3a4030';
  g.fillRect(0, 0, 1024, 1024);
  const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = rnd(i) < 0.5 ? 'rgba(30,36,22,0.35)' : 'rgba(86,78,58,0.22)';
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
  const skirt = new THREE.Mesh(new THREE.CircleGeometry(70, 32), new THREE.MeshStandardMaterial({ color: 0x2a3124, roughness: 1 }));
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.y = -0.03;
  group.add(skirt);

  const fountain = cloneProp(G, 'town/fountain-round', 0, 0, 1.7);
  group.add(fountain);
  const beacon = new THREE.PointLight(0xff9a40, 28, 18, 1.6);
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
    const l = new THREE.PointLight(0xffb060, 6, 7, 1.8);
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

  return { group, lamps, spots, flames: group.children.filter((o) => o.isSprite) };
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
  const wallAt = (x, z, sy) => walls.push({ x, z, s: T, sy });
  for (let ix = -1; ix <= cols; ix++) {
    wallAt(x0 + (ix + 0.5) * T, z0 - T * 0.5, 1.15);
    wallAt(x0 + (ix + 0.5) * T, z0 + room.d + T * 0.5, 1.15);
  }
  for (let iz = 0; iz < rows; iz++) {
    const z = z0 + (iz + 0.5) * T;
    wallAt(x0 - T * 0.5, z, Math.abs(z) < 2.2 ? 0.35 : 1.15);
    const doorGap = Math.abs(z) < 2.2;
    wallAt(x0 + room.w + T * 0.5, z, doorGap ? 0.35 : 1.15);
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
  const spots = [
    [x0 + 2.2, z0 + 2.2], [x0 + room.w - 2.2, z0 + 2.2],
    [x0 + 2.2, z0 + room.d - 2.2], [x0 + room.w - 2.2, z0 + room.d - 2.2],
    [x0 + room.w * 0.5, z0 + 2], [x0 + room.w * 0.5, z0 + room.d - 2],
  ];
  spots.forEach(([x, z], i) => {
    decor.push({ path: props[i % props.length], x, z, s: props[i % props.length].includes('candle') ? 1.7 : 1.3, r: i });
  });
  const by = {};
  for (const d of decor) (by[d.path] ||= []).push(d);
  for (const k in by) stamp(G, k, by[k], group, true);

  const lampPos = [[x0 + 3, 0], [x0 + room.w - 3, 0]];
  if (room.kind === 'boss' || room.kind === 'rest') lampPos.push([x0 + room.w * 0.55, 0]);
  for (const [x, z] of lampPos) {
    addFlame(group, x, 1.15, z, room.kind === 'boss' ? 1.3 : 0.85, theme.lamp);
    const l = new THREE.PointLight(theme.lamp, room.kind === 'boss' ? 18 : 9, 11, 1.6);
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
