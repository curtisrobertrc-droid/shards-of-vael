// Fails when a staged package would 404 at runtime.
//   - every relative import in staged .js / .mjs must be a file inside the stage
//   - every non-data URI in a staged .glb must be a file inside the stage
//
// Usage: node tools/stage-check.mjs <staged-dir>
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const JSON_CHUNK = 0x4E4F534A;

function isRelative(spec) {
  return spec.startsWith('./') || spec.startsWith('../');
}

function isIdentStart(ch) {
  return /[A-Za-z_$]/.test(ch);
}

function skipLineComment(src, i) {
  while (i < src.length && src[i] !== '\n') i++;
  return i;
}

function skipBlockComment(src, i) {
  i += 2;
  while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++;
  return Math.min(src.length, i + 2);
}

function readQuoted(src, i) {
  const q = src[i];
  let j = i + 1;
  let value = '';
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') {
      j++;
      if (j < src.length) value += src[j++];
      continue;
    }
    j++;
    if (ch === q) return { value, end: j };
    value += ch;
  }
  return { value, end: j };
}

function readWord(src, i) {
  const start = i;
  i++;
  while (i < src.length && /[\w$]/.test(src[i])) i++;
  return { word: src.slice(start, i), end: i };
}

// Specifier of an import or export that is actually code, not a comment or string.
function readSpec(src, i) {
  while (i < src.length && /\s/.test(src[i])) i++;
  if (src[i] === '/' && src[i + 1] === '/') return readSpec(src, skipLineComment(src, i));
  if (src[i] === '/' && src[i + 1] === '*') return readSpec(src, skipBlockComment(src, i));
  if (src[i] === '(') {
    i++;
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src[i] !== "'" && src[i] !== '"') return null;
    const str = readQuoted(src, i);
    return { spec: str.value, end: str.end };
  }
  if (src[i] === "'" || src[i] === '"') {
    const str = readQuoted(src, i);
    return { spec: str.value, end: str.end };
  }
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') { i = skipLineComment(src, i); continue; }
    if (c === '/' && n === '*') { i = skipBlockComment(src, i); continue; }
    if (c === "'" || c === '"' || c === '`') { i = readQuoted(src, i).end; continue; }
    if (c === ';') return null;
    if (isIdentStart(c)) {
      const ident = readWord(src, i);
      i = ident.end;
      if (ident.word !== 'from') continue;
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src[i] !== "'" && src[i] !== '"') continue;
      const str = readQuoted(src, i);
      return { spec: str.value, end: str.end };
    }
    i++;
  }
  return null;
}

function specsIn(src) {
  const specs = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '/' && n === '/') { i = skipLineComment(src, i); continue; }
    if (c === '/' && n === '*') { i = skipBlockComment(src, i); continue; }
    if (c === "'" || c === '"' || c === '`') { i = readQuoted(src, i).end; continue; }
    if (isIdentStart(c)) {
      const ident = readWord(src, i);
      i = ident.end;
      if (ident.word !== 'import' && ident.word !== 'export') continue;
      const found = readSpec(src, i);
      if (!found) continue;
      i = found.end;
      const spec = found.spec.split('#')[0].split('?')[0];
      if (isRelative(spec)) specs.push(spec);
      continue;
    }
    i++;
  }
  return specs;
}

function isInside(root, file) {
  const rel = path.relative(root, file);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function resolveRef(baseFile, ref) {
  try {
    return new URL(ref, pathToFileURL(baseFile));
  } catch {
    return new URL(encodeURI(ref), pathToFileURL(baseFile));
  }
}

async function filesUnder(dir, exts) {
  const out = [];
  async function walk(current) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full);
    }
  }
  await walk(dir);
  return out;
}

function gltfJson(buf) {
  if (buf.length < 20 || buf.toString('utf8', 0, 4) !== 'glTF') {
    throw new Error('not a glb');
  }
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32LE(offset);
    const type = buf.readUInt32LE(offset + 4);
    if (offset + 8 + len > buf.length) throw new Error('truncated chunk');
    if (type === JSON_CHUNK) {
      return JSON.parse(buf.subarray(offset + 8, offset + 8 + len).toString('utf8'));
    }
    offset += 8 + len;
  }
  throw new Error('no JSON chunk');
}

function collectUris(node, found) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectUris(item, found);
    return;
  }
  if (typeof node.uri === 'string' && node.uri.trim()) found.push(node.uri.trim());
  for (const value of Object.values(node)) collectUris(value, found);
}

export async function checkStage(dir) {
  const root = path.resolve(dir);
  const rootStat = await stat(root);
  if (!rootStat.isDirectory()) throw new Error('not a directory: ' + dir);

  const groups = new Map();
  function miss(key, detail) {
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(detail);
  }

  async function expectFile(abs, detail) {
    if (!isInside(root, abs)) {
      miss(detail, 'resolves outside the stage');
      return;
    }
    const rel = path.relative(root, abs);
    let st;
    try {
      st = await stat(abs);
    } catch {
      miss(rel, detail);
      return;
    }
    if (!st.isFile()) miss(rel + ' (not a file)', detail);
  }

  const scripts = await filesUnder(root, ['.js', '.mjs']);
  let imports = 0;
  for (const file of scripts) {
    const src = await readFile(file, 'utf8');
    const relFile = path.relative(root, file);
    for (const spec of specsIn(src)) {
      imports++;
      const url = resolveRef(file, spec);
      if (url.protocol !== 'file:') {
        miss(relFile + ' imports ' + spec, 'not a file in the stage');
        continue;
      }
      await expectFile(fileURLToPath(url), relFile + ' imports ' + spec);
    }
  }

  const models = await filesUnder(root, ['.glb']);
  let uris = 0;
  for (const file of models) {
    const relFile = path.relative(root, file);
    let doc;
    try {
      doc = gltfJson(await readFile(file));
    } catch (err) {
      miss(relFile, err.message);
      continue;
    }
    const found = [];
    collectUris(doc, found);
    for (const uri of found) {
      if (uri.startsWith('data:')) continue;
      uris++;
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(uri)) {
        miss(relFile + ' references ' + uri, 'external URI, not in the stage');
        continue;
      }
      const clean = uri.split('#')[0].split('?')[0].replace(/\\/g, '/');
      const url = resolveRef(file, clean);
      if (url.protocol !== 'file:') {
        miss(relFile + ' references ' + uri, 'external URI, not in the stage');
        continue;
      }
      await expectFile(fileURLToPath(url), relFile + ' references ' + uri);
    }
  }

  return {
    scripts: scripts.length,
    imports,
    models: models.length,
    uris,
    missing: groups,
  };
}

async function main() {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: node tools/stage-check.mjs <staged-dir>');
    process.exit(2);
  }
  let result;
  try {
    result = await checkStage(dir);
  } catch (err) {
    console.error('stage-check', dir, err.message);
    process.exit(2);
  }
  const rel = path.relative(process.cwd(), path.resolve(dir));
  const label = !rel || rel.startsWith('..') ? path.resolve(dir) : rel;
  if (result.missing.size) {
    console.error('stage-check FAIL', label);
    for (const [key, details] of result.missing) {
      console.error('missing', key);
      for (const detail of details) console.error('  ' + detail);
    }
    console.error(result.missing.size + ' missing');
    process.exit(1);
  }
  console.log('ok', label, '—', result.scripts, 'js files,', result.imports, 'relative imports,', result.models, 'models,', result.uris, 'model uris');
}

const invoked = process.argv[1] && path.resolve(process.argv[1]);
if (invoked === fileURLToPath(import.meta.url)) {
  main();
}
