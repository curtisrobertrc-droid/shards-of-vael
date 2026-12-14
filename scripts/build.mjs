// Builds three packages from the playable game.
//   dist/pages  — GitHub Pages, no ads
//   dist/shards-of-vael-itch.zip — itch.io, index.html at the zip root, no ads
//   dist/shards-of-vael-y8.zip — Y8, index.html at the zip root, local ad stubs only
//
// Usage: node scripts/build.mjs
import { mkdir, readFile, writeFile, cp, rm, access } from 'node:fs/promises';
import { execFileSync, execSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const pages = path.join(dist, 'pages');
const y8dir = path.join(dist, 'y8');

const assetsJs = await readFile(path.join(root, 'js/assets.js'), 'utf8');
const assets = [...assetsJs.matchAll(/'((?:chars|grave|dun|town|surv|nature)\/[^']+)'/g)].map((m) => m[1]);
const audioJs = await readFile(path.join(root, 'js/audio.js'), 'utf8');
const sfx = [...audioJs.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]).filter((n) => !n.startsWith('music') && n !== 'menu' && n !== 'hub' && n !== 'vault' && n !== 'lowpass' && n !== 'explore' && n !== 'fight' && n !== 'boss' && n !== 'down' && n !== 'soft');
const music = ['music_menu.mp3', 'music_hub.mp3', 'music_vault.mp3'];

async function stage(dir, { y8 }) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  for (const file of ['index.html', 'style.css', '.nojekyll']) {
    await cp(path.join(root, file), path.join(dir, file));
  }
  await cp(path.join(root, 'js'), path.join(dir, 'js'), { recursive: true, filter: (src) => !src.endsWith('y8.js') || y8 });
  if (!y8) {
    await rm(path.join(dir, 'js/y8.js'), { force: true });
  } else {
    await cp(path.join(root, 'js/y8.js'), path.join(dir, 'js/y8.js'));
    let html = await readFile(path.join(dir, 'index.html'), 'utf8');
    html = html.replace('<script type="module" src="js/main.js"></script>', '<script src="js/y8.js"></script>\n<script type="module" src="js/main.js"></script>');
    await writeFile(path.join(dir, 'index.html'), html);
  }
  await mkdir(path.join(dir, 'lib/addons'), { recursive: true });
  for (const file of ['three.module.min.js', 'LICENSE-three.txt']) {
    await cp(path.join(root, 'lib', file), path.join(dir, 'lib', file));
  }
  for (const file of ['GLTFLoader.js', 'SkeletonUtils.js', 'BufferGeometryUtils.js']) {
    await cp(path.join(root, 'lib/addons', file), path.join(dir, 'lib/addons', file));
  }
  await cp(path.join(root, 'fonts'), path.join(dir, 'fonts'), { recursive: true });
  await mkdir(path.join(dir, 'audio'), { recursive: true });
  for (const file of music) await cp(path.join(root, 'audio', file), path.join(dir, 'audio', file));
  const sfxFiles = new Set(['amb_wind', 'crow1', 'hit1', 'hit2', 'hit3', 'crit', 'hurt', 'bash', 'cleave', 'coin', 'loot', 'quest', 'click', 'kill', 'heal', 'whoosh', 'level', 'portal', 'bell']);
  for (const n of sfx) if (sfxFiles.has(n) || n.startsWith('hit')) sfxFiles.add(n);
  for (const n of sfxFiles) {
    try { await access(path.join(root, 'audio', n + '.mp3')); await cp(path.join(root, 'audio', n + '.mp3'), path.join(dir, 'audio', n + '.mp3')); } catch { /* optional */ }
  }
  for (const a of assets) {
    const from = path.join(root, 'assets', a + '.glb');
    const to = path.join(dir, 'assets', a + '.glb');
    await mkdir(path.dirname(to), { recursive: true });
    await cp(from, to);
  }
  // Models reference assets/<kit>/Textures/ next to the .glb (usually colormap.png).
  for (const folder of new Set(assets.map((a) => a.split('/')[0]))) {
    const tex = path.join(root, 'assets', folder, 'Textures');
    try {
      await access(tex);
    } catch {
      continue;
    }
    await cp(tex, path.join(dir, 'assets', folder, 'Textures'), { recursive: true });
  }
  for (const lic of ['LICENSE-kenney.txt', 'LICENSE-kenney-audio.txt']) {
    await cp(path.join(root, 'assets', lic), path.join(dir, 'assets', lic));
  }
  await cp(path.join(root, 'CREDITS.md'), path.join(dir, 'CREDITS.md'));
}

function checkStaged(dir) {
  execFileSync(process.execPath, [path.join(root, 'tools/stage-check.mjs'), dir], { stdio: 'inherit' });
}

function zip(dir, outName) {
  const out = path.join(dist, outName);
  execSync(`rm -f ${JSON.stringify(out)} && cd ${JSON.stringify(dir)} && zip -qr ${JSON.stringify(out)} .`);
  const size = execSync(`du -h ${JSON.stringify(out)}`).toString().trim();
  console.log(size);
}

await stage(pages, { y8: false });
await stage(y8dir, { y8: true });
const y8html = await readFile(path.join(y8dir, 'index.html'), 'utf8');
if (!y8html.includes('js/y8.js')) throw new Error('Y8 package is missing the stub');
const pagesHtml = await readFile(path.join(pages, 'index.html'), 'utf8');
if (pagesHtml.includes('y8.js')) throw new Error('Pages package must not reference ads');
// dist/pages is what the itch zip contains. The repository root Pages site is not staged here.
checkStaged(pages);
checkStaged(y8dir);
zip(pages, 'shards-of-vael-itch.zip');
zip(y8dir, 'shards-of-vael-y8.zip');
console.log('pages', pages);
console.log('assets', assets.length, 'sfx candidates', sfx.length);
