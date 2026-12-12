import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/GLTFLoader.js';
import * as SkeletonUtils from '../lib/addons/SkeletonUtils.js';

export const ASSET_LIST = [
  'chars/character-knight', 'chars/character-soldier', 'chars/character-male-c', 'chars/character-female-b',
  'chars/character-zombie', 'chars/character-raider', 'chars/weapon-sword', 'chars/shield-round',
  'grave/character-skeleton', 'grave/character-ghost',
  'dun/character-orc', 'dun/floor', 'dun/floor-detail', 'dun/wall', 'dun/column', 'dun/barrel', 'dun/rocks',
  'dun/chest', 'dun/gate', 'dun/potion', 'dun/coin', 'dun/wood-structure',
  'town/fountain-round', 'town/stall-red', 'town/lantern', 'town/wall-wood', 'town/wall-wood-door',
  'town/wall-wood-window-shutters', 'town/roof-gable', 'town/banner-red',
  'surv/campfire-pit', 'surv/signpost',
  'nature/tree_pineTallA', 'nature/tree_default_dark', 'grave/pine-crooked', 'grave/fire-basket', 'grave/candle',
];

const RECOLOR = { leafsGreen: 0x4a5a30, leafsDark: 0x2c3826, leafsFall: 0x5a4028, grass: 0x4d5832, dirt: 0x5a4e40, woodBark: 0x4a3626, woodBarkDark: 0x33261c, stone: 0x4e4c48, stoneDark: 0x3c3a37, corn: 0x6a6040, colorRed: 0x6a2a22, colorYellow: 0x6a6038, colorPurple: 0x4a3a5a };
const GRADE = {
  town: { desat: 0.72, dark: 0.72, t: [1.02, 0.97, 0.9] },
  grave: { desat: 0.7, dark: 0.78, t: [1.0, 0.97, 0.92] },
  surv: { desat: 0.5, dark: 0.76, t: [0.98, 0.95, 0.94] },
  dun: { desat: 0.4, dark: 0.8, t: [1, 0.97, 0.95] },
  chars: { desat: 0.38, dark: 0.84, t: [0.97, 0.97, 1.02] },
};
const graded = new Map();
const tmpHSL = {};

function gradeColor(col, desat, dark) {
  col.getHSL(tmpHSL);
  col.setHSL(tmpHSL.h, tmpHSL.s * (1 - desat), tmpHSL.l * dark);
}

function gradeMap(tex, kit) {
  const o = GRADE[kit];
  const img = tex.image;
  if (!o || !img || !img.width) return tex;
  const key = `${kit}:${img.width}x${img.height}`;
  if (graded.has(key)) return graded.get(key);
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  try {
    const d = g.getImageData(0, 0, c.width, c.height);
    const a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], gg = a[i + 1], b = a[i + 2];
      const l = 0.3 * r + 0.59 * gg + 0.11 * b;
      a[i] = (r + (l - r) * o.desat) * o.dark * o.t[0];
      a[i + 1] = (gg + (l - gg) * o.desat) * o.dark * o.t[1];
      a[i + 2] = (b + (l - b) * o.desat) * o.dark * o.t[2];
    }
    g.putImageData(d, 0, 0);
  } catch (e) { graded.set(key, tex); return tex; }
  const t = new THREE.CanvasTexture(c);
  t.flipY = tex.flipY; t.colorSpace = tex.colorSpace;
  t.wrapS = tex.wrapS; t.wrapT = tex.wrapT;
  t.magFilter = tex.magFilter; t.minFilter = tex.minFilter;
  graded.set(key, t);
  return t;
}

export async function loadAssets(onProgress) {
  const loader = new GLTFLoader();
  const G = {};
  let done = 0;
  await Promise.all(ASSET_LIST.map(async (p) => {
    const g = await loader.loadAsync(`assets/${p}.glb`);
    const kit = p.split('/')[0];
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      const m = o.material;
      if (!m) return;
      m.metalness = 0;
      m.roughness = 1;
      if (kit === 'nature') {
        if (RECOLOR[m.name] !== undefined) m.color.setHex(RECOLOR[m.name]);
        else gradeColor(m.color, 0.7, 0.68);
      } else if (m.map) m.map = gradeMap(m.map, kit);
      else gradeColor(m.color, 0.4, 0.74);
    });
    G[p] = g;
    done++;
    onProgress(done / ASSET_LIST.length);
  }));
  return { G, SkeletonUtils };
}
