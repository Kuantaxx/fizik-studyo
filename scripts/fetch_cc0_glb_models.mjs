#!/usr/bin/env node
/**
 * Downloads verified license-free (CC0 1.0 / NASA Public Domain) 3D models,
 * optimizes embedded PBR textures to 512px JPEG, packs each asset into a
 * self-contained glTF 2.0 binary (.glb) under assets/models/cc0/, and writes
 * assets/models/cc0/credits.json.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';

const ROOT = resolve(new URL('..', import.meta.url).pathname);
const OUT_DIR = join(ROOT, 'assets', 'models', 'cc0');
mkdirSync(OUT_DIR, { recursive: true });

const POLYHAVEN_MODELS = [
  { id: 'vintage_microscope', out: 'vintage_microscope.glb', usage: 'Bilim Tarihi Müzesi (optik/mikroskopi vitrinleri) ve 3B optik düzenekleri' },
  { id: 'industrial_microscope', out: 'industrial_microscope.glb', usage: '3B Fizik Laboratuvarı tezgahı ve modern fizik vitrinleri' },
  { id: 'chemistry_set', out: 'chemistry_set.glb', usage: 'Bilim Tarihi Müzesi (atom/kimya vitrinleri) ve 3B Fizik Laboratuvarı' },
  { id: 'bunsen_burner', out: 'bunsen_burner.glb', usage: 'Bilim Tarihi Müzesi (termodinamik vitrinleri) ve 3B Fizik Laboratuvarı' },
  { id: 'magnifying_glass_01', out: 'magnifying_glass.glb', usage: 'Bilim Tarihi Müzesi (optik vitrinleri) ve 3B Fizik Laboratuvarı optik tezgahı' },
  { id: 'seadogs_compass', out: 'brass_compass.glb', usage: 'Bilim Tarihi Müzesi (manyetizma/seyir vitrinleri)' },
  { id: 'Camera_01', out: 'vintage_camera.glb', usage: 'Bilim Tarihi Müzesi (optik/ışık vitrinleri)' },
  { id: 'binoculars', out: 'binoculars.glb', usage: 'Bilim Tarihi Müzesi (astronomi/gözlem vitrinleri)' },
  { id: 'vintage_pocket_watch', out: 'pocket_watch.glb', usage: 'Bilim Tarihi Müzesi (zaman/mekanik/görelilik vitrinleri)' },
  { id: 'vintage_spacecraft_instrument', out: 'spacecraft_instrument.glb', usage: 'Bilim Tarihi Müzesi ve TUA Uzay Görev Kontrol Merkezi telemetri konsolu' },
  { id: 'lightbulb_01', out: 'lightbulb.glb', usage: 'Bilim Tarihi Müzesi (elektrik vitrinleri) ve TUA Güç istasyonu ışık kaynağı' },
  { id: 'desk_lamp_arm_01', out: 'desk_lamp.glb', usage: '3B Fizik Laboratuvarı çalışma tezgahı lambası' },
  { id: 'vintage_grandfather_clock_01', out: 'grandfather_clock.glb', usage: 'Bilim Tarihi Müzesi ana galeri mimari sarkaçlı saati' },
];

const NASA_MODELS = [
  {
    name: 'Saturn V',
    path: '3D Models/Saturn V/Saturn V.glb',
    out: 'saturn_v.glb',
    pageUrl: 'https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/Saturn%20V',
    usage: 'TUA Uzay Görev Kontrol Merkezi fırlatma istasyonu roket modeli'
  }
];

function curlBytes(url) {
  return execFileSync('curl', ['-fsSL', '--retry', '3', '--retry-delay', '1', url], { maxBuffer: 64 * 1024 * 1024 });
}

function curlJson(url) {
  return JSON.parse(curlBytes(url).toString('utf8'));
}

function pad4(buf, padByte = 0x00) {
  const rem = buf.length % 4;
  if (rem === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, padByte)]);
}

function optimizeImageToJpeg(rawBuf, origName, workDir, maxDim = 512) {
  const ext = extname(origName).toLowerCase() || '.jpg';
  const inFile = join(workDir, `in_${Math.random().toString(36).slice(2)}${ext}`);
  const outFile = join(workDir, `out_${Math.random().toString(36).slice(2)}.jpg`);
  writeFileSync(inFile, rawBuf);
  // Keep PNG if it has alpha channel (e.g. glass/opacity); otherwise convert & resize to compact JPEG
  let hasAlpha = false;
  if (ext === '.png') {
    try {
      const info = execFileSync('sips', ['-g', 'hasAlpha', inFile], { encoding: 'utf8' });
      hasAlpha = /hasAlpha:\s*yes/i.test(info);
    } catch {}
  }
  if (hasAlpha) {
    const outPng = outFile.replace(/\.jpg$/, '.png');
    execFileSync('sips', ['-Z', String(maxDim), inFile, '--out', outPng], { stdio: 'ignore' });
    return { bytes: readFileSync(outPng), mimeType: 'image/png' };
  }
  execFileSync('sips', ['-Z', String(maxDim), '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', inFile, '--out', outFile], { stdio: 'ignore' });
  return { bytes: readFileSync(outFile), mimeType: 'image/jpeg' };
}

function packGltfToGlb(gltf, binBuffer, imageBuffers) {
  const chunks = [];
  let cursor = 0;

  // 1. Main geometry buffer at offset 0
  const mainBin = pad4(binBuffer, 0x00);
  chunks.push(mainBin);
  cursor += mainBin.length;

  // 2. Append each image buffer as a new bufferView
  gltf.bufferViews = Array.isArray(gltf.bufferViews) ? gltf.bufferViews : [];
  if (Array.isArray(gltf.images)) {
    gltf.images.forEach((imgDef, idx) => {
      const item = imageBuffers[idx];
      if (!item) return;
      const padded = pad4(item.bytes, 0x00);
      const bvIdx = gltf.bufferViews.length;
      gltf.bufferViews.push({
        buffer: 0,
        byteOffset: cursor,
        byteLength: item.bytes.length
      });
      chunks.push(padded);
      cursor += padded.length;
      delete imgDef.uri;
      imgDef.bufferView = bvIdx;
      imgDef.mimeType = item.mimeType;
    });
  }

  // 3. Single embedded buffer
  gltf.buffers = [{ byteLength: cursor }];

  const jsonBuf = pad4(Buffer.from(JSON.stringify(gltf), 'utf8'), 0x20);
  const binChunk = Buffer.concat(chunks);
  const totalLength = 12 + 8 + jsonBuf.length + 8 + binChunk.length;

  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);          // version 2
  header.writeUInt32LE(totalLength, 8);

  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(binChunk.length, 0);
  binHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  return Buffer.concat([header, jsonHeader, jsonBuf, binHeader, binChunk]);
}

function countTriangles(gltf) {
  let tris = 0;
  for (const mesh of (gltf.meshes || [])) {
    for (const prim of (mesh.primitives || [])) {
      if (prim.indices != null) {
        tris += Math.floor((gltf.accessors?.[prim.indices]?.count || 0) / 3);
      } else if (prim.attributes?.POSITION != null) {
        tris += Math.floor((gltf.accessors?.[prim.attributes.POSITION]?.count || 0) / 3);
      }
    }
  }
  return tris;
}

const credits = [];
const workDir = mkdtempSync(join(tmpdir(), 'fizik-cc0-glb-'));

try {
  for (const item of POLYHAVEN_MODELS) {
    console.log(`Fetching Poly Haven CC0: ${item.id}...`);
    const filesMeta = curlJson(`https://api.polyhaven.com/files/${item.id}`);
    const entry = filesMeta?.gltf?.['1k']?.gltf;
    if (!entry?.url) throw new Error(`No 1k gltf for ${item.id}`);

    const gltf = curlJson(entry.url);
    const includes = entry.include || {};

    // Find geometry .bin URI
    const binUri = gltf.buffers?.[0]?.uri;
    if (!binUri || !includes[binUri]?.url) {
      throw new Error(`Missing bin include ${binUri} for ${item.id}`);
    }
    const binBuf = curlBytes(includes[binUri].url);

    // Download & optimize each referenced texture image
    const imageBuffers = [];
    for (const imgDef of (gltf.images || [])) {
      const uri = imgDef.uri;
      const inc = includes[uri] || Object.entries(includes).find(([k]) => basename(k) === basename(uri))?.[1];
      if (!inc?.url) {
        console.warn(`  [warn] Missing image include ${uri} for ${item.id}`);
        imageBuffers.push(null);
        continue;
      }
      const raw = curlBytes(inc.url);
      imageBuffers.push(optimizeImageToJpeg(raw, uri, workDir, 512));
    }

    gltf.asset = {
      ...(gltf.asset || { version: '2.0' }),
      extras: {
        source: `https://polyhaven.com/a/${item.id}`,
        license: 'CC0 1.0 Universal (Public Domain)',
        author: 'Poly Haven'
      }
    };

    const glb = packGltfToGlb(gltf, binBuf, imageBuffers);
    const outPath = join(OUT_DIR, item.out);
    writeFileSync(outPath, glb);
    const tris = countTriangles(gltf);
    console.log(`  -> ${item.out}: ${Math.round(glb.length / 1024)} KiB (${tris} tris, ${imageBuffers.filter(Boolean).length} PBR maps)`);

    credits.push({
      file: `assets/models/cc0/${item.out}`,
      assetId: item.id,
      provider: 'Poly Haven',
      license: 'CC0 1.0 Universal (Public Domain)',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      sourceUrl: `https://polyhaven.com/a/${item.id}`,
      bytes: glb.length,
      triangles: tris,
      usage: item.usage
    });
  }

  for (const item of NASA_MODELS) {
    console.log(`Fetching NASA Public Domain: ${item.name}...`);
    const url = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/' + item.path.split('/').map(encodeURIComponent).join('/');
    const glb = curlBytes(url);
    const magic = glb.readUInt32LE(0);
    if (magic !== 0x46546c67) throw new Error(`Invalid GLB header for ${item.name}`);
    const jlen = glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.subarray(20, 20 + jlen).toString('utf8'));
    const outPath = join(OUT_DIR, item.out);
    writeFileSync(outPath, glb);
    const tris = countTriangles(gltf);
    console.log(`  -> ${item.out}: ${Math.round(glb.length / 1024)} KiB (${tris} tris)`);

    credits.push({
      file: `assets/models/cc0/${item.out}`,
      assetId: item.name,
      provider: 'NASA 3D Resources',
      license: 'Public Domain (U.S. Government Work)',
      licenseUrl: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
      sourceUrl: item.pageUrl,
      bytes: glb.length,
      triangles: tris,
      usage: item.usage
    });
  }

  const totalBytes = credits.reduce((s, c) => s + c.bytes, 0);
  writeFileSync(join(OUT_DIR, 'credits.json'), JSON.stringify({
    description: 'Fizik Stüdyo 3B sahneleri için lisanssız (CC0 1.0 / Kamu Malı) yüksek kaliteli PBR glTF 2.0 (.glb) modelleri.',
    totalFiles: credits.length,
    totalBytes,
    models: credits
  }, null, 2) + '\n');
  console.log(`\nDone! ${credits.length} license-free GLB models written (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total).`);
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
