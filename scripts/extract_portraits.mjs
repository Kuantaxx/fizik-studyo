#!/usr/bin/env node
/**
 * Extracts embedded base64 portrait modules into:
 *   1. Binary image files under assets/ (loaded lazily on demand over HTTP/HTTPS).
 *   2. Classic offline script wrappers under vendor/ (loaded lazily via <script> under file://
 *      so WebGL CanvasTexture draws are never tainted by cross-origin file:// restrictions).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseDataUri(uri) {
  const match = /^data:image\/([a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(uri);
  if (!match) throw new Error('Unsupported portrait data URI format');
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  return { ext, buffer: Buffer.from(match[2], 'base64') };
}

async function run() {
  const sciMod = await import(pathToFileURL(resolve(rootDir, 'src/core/city_webgl/scientist_portraits_data.js')).href);
  const ekinMod = await import(pathToFileURL(resolve(rootDir, 'src/core/ekin_portrait_data.js')).href);

  const portraitsDir = resolve(rootDir, 'assets/scientists/portraits');
  mkdirSync(portraitsDir, { recursive: true });

  const portraits = sciMod.SCIENTIST_PORTRAITS || {};
  const manifest = {};
  let sciBytes = 0;

  for (const [id, uri] of Object.entries(portraits)) {
    const { ext, buffer } = parseDataUri(uri);
    const filename = `${id}.${ext}`;
    writeFileSync(resolve(portraitsDir, filename), buffer);
    manifest[id] = `assets/scientists/portraits/${filename}`;
    sciBytes += buffer.byteLength;
  }

  // Lazy classic-script fallback strictly for file:// CanvasTexture safety
  writeFileSync(
    resolve(rootDir, 'vendor/scientist-portraits.js'),
    `globalThis.__SCIENTIST_PORTRAITS__=${JSON.stringify(portraits)};\n`,
    'utf8'
  );

  // Extract Ekin cutout & avatar
  let ekinBytes = 0;
  const ekinPayload = {};
  if (ekinMod.EKIN_CUTOUT_DATA_URI) {
    const { ext, buffer } = parseDataUri(ekinMod.EKIN_CUTOUT_DATA_URI);
    writeFileSync(resolve(rootDir, `assets/ekin_cutout.${ext}`), buffer);
    ekinPayload.cutout = ekinMod.EKIN_CUTOUT_DATA_URI;
    ekinBytes += buffer.byteLength;
  }
  if (ekinMod.EKIN_AVATAR_DATA_URI) {
    const { ext, buffer } = parseDataUri(ekinMod.EKIN_AVATAR_DATA_URI);
    writeFileSync(resolve(rootDir, `assets/ekin_avatar.${ext}`), buffer);
    ekinPayload.avatar = ekinMod.EKIN_AVATAR_DATA_URI;
    ekinBytes += buffer.byteLength;
  }

  writeFileSync(
    resolve(rootDir, 'vendor/ekin-portrait.js'),
    `globalThis.__EKIN_PORTRAIT__=${JSON.stringify(ekinPayload)};\n`,
    'utf8'
  );

  console.log(
    `Extracted ${Object.keys(manifest).length} scientist portraits (${(sciBytes / 1024).toFixed(1)} KB raw) ` +
    `and Ekin assets (${(ekinBytes / 1024).toFixed(1)} KB raw).`
  );
}

run();
